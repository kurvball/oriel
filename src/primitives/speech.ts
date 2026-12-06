import type { Speech } from './host.tsx';

const synthesis = (): SpeechSynthesis | undefined =>
  'speechSynthesis' in globalThis ? globalThis.speechSynthesis : undefined;

const tagOf = (tag: string) => tag.toLowerCase().replaceAll('_', '-');

const languageOf = (tag: string) => tagOf(tag).split('-')[0] ?? '';

const pageTag = () => globalThis.document?.documentElement.lang || globalThis.navigator?.language || 'en';

let chosen: { from: SpeechSynthesis; voices: Map<string, SpeechSynthesisVoice | null> } | undefined;

let speaking: SpeechSynthesisUtterance | undefined;

function forget() {
  chosen = undefined;
}

function pick(voices: SpeechSynthesisVoice[], wanted: string): SpeechSynthesisVoice | undefined {
  const tag = tagOf(wanted);
  const language = languageOf(wanted);
  const local = voices.filter((each) => each.localService && languageOf(each.lang) === language);
  const exact = local.filter((each) => tagOf(each.lang) === tag);
  return exact.find((each) => each.default) ?? exact[0] ?? local.find((each) => each.default) ?? local[0];
}

function voiceFor(lang: string | undefined): SpeechSynthesisVoice | undefined {
  const speech = synthesis();
  if (!speech) return undefined;
  const wanted = lang || pageTag();
  if (chosen?.from !== speech) {
    chosen = { from: speech, voices: new Map() };
    if (typeof speech.addEventListener === 'function') speech.addEventListener('voiceschanged', forget);
  }
  const known = chosen.voices.get(wanted);
  if (known !== undefined) return known ?? undefined;
  const voices = speech.getVoices();
  const found = pick(voices, wanted);
  if (found || voices.length > 0) chosen.voices.set(wanted, found ?? null);
  return found;
}

export const browserSpeech: Speech = {
  subscribe: (change) => {
    const speech = synthesis();
    if (typeof speech?.addEventListener !== 'function') return () => undefined;
    const changed = () => {
      forget();
      change();
    };
    speech.addEventListener('voiceschanged', changed);
    return () => speech.removeEventListener('voiceschanged', changed);
  },
  available: (lang) => voiceFor(lang) !== undefined,
  speak: (text, { lang, done }) => {
    const speech = synthesis();
    const voice = voiceFor(lang);
    if (!speech || !voice || typeof SpeechSynthesisUtterance === 'undefined') {
      done();
      return () => undefined;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    const listening = new AbortController();
    const leave = () => {
      listening.abort();
      if (speaking === utterance) speaking = undefined;
    };
    const stop = () => {
      const current = speaking === utterance;
      leave();
      if (current) speech.cancel();
    };
    const finish = () => {
      leave();
      done();
    };
    const hide = () => {
      stop();
      done();
    };
    utterance.addEventListener('end', finish, { signal: listening.signal });
    utterance.addEventListener('error', finish, { signal: listening.signal });
    globalThis.addEventListener?.('pagehide', hide, { signal: listening.signal });
    if (speech.speaking || speech.pending) speech.cancel();
    speaking = utterance;
    speech.speak(utterance);
    return stop;
  },
};
