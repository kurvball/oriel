import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserSpeech } from './speech.ts';

interface Voice {
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
}

class Utterance extends EventTarget {
  voice: Voice | null = null;
  lang = '';
  text: string;
  constructor(text: string) {
    super();
    this.text = text;
  }
}

function synthesis(voices: Voice[]) {
  const spoken: Utterance[] = [];
  const box = {
    spoken,
    speaking: false,
    pending: false,
    getVoices: vi.fn(() => voices),
    speak: (utterance: Utterance) => {
      spoken.push(utterance);
      box.speaking = true;
    },
    cancel: vi.fn(() => {
      box.speaking = false;
    }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  return box;
}

const voice = (name: string, lang: string, localService = true, isDefault = false): Voice => ({
  name,
  lang,
  localService,
  default: isDefault,
});

const chosen = (lang?: string) => {
  const done = vi.fn();
  browserSpeech.speak('Ready.', { lang, done });
  return done;
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.lang = '';
});

describe('browserSpeech', () => {
  it('has no voice where the browser has no speech, and ends at once', () => {
    expect(browserSpeech.available()).toBe(false);
    expect(chosen()).toHaveBeenCalledTimes(1);
    expect(browserSpeech.subscribe(vi.fn())()).toBeUndefined();
  });

  it('reads with a voice on this device in the page’s language, never an online one', () => {
    document.documentElement.lang = 'fr-CA';
    const speech = synthesis([
      voice('Online', 'fr-CA', false, true),
      voice('English', 'en-US', true, true),
      voice('France', 'fr-FR'),
      voice('Amélie', 'fr_CA'),
    ]);
    vi.stubGlobal('speechSynthesis', speech);
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    expect(browserSpeech.available()).toBe(true);
    const done = vi.fn();
    const stop = browserSpeech.speak('Le plan est prêt.', { done });
    const [said] = speech.spoken;
    expect(said?.text).toBe('Le plan est prêt.');
    expect(said?.voice?.name).toBe('Amélie');
    expect(said?.lang).toBe('fr_CA');
    expect(speech.cancel).not.toHaveBeenCalled();
    said?.dispatchEvent(new Event('end'));
    expect(done).toHaveBeenCalledTimes(1);
    stop();
    expect(speech.cancel).not.toHaveBeenCalled();
  });

  it('prefers the exact language, then the default voice, and the text’s language over the page’s', () => {
    document.documentElement.lang = 'en-GB';
    const speech = synthesis([
      voice('American', 'en-US', true, true),
      voice('British', 'en-GB'),
      voice('Québec', 'fr-CA'),
      voice('Paris', 'fr-FR', true, true),
    ]);
    vi.stubGlobal('speechSynthesis', speech);
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    chosen();
    chosen('fr-BE');
    chosen('fr-CA');
    expect(speech.spoken.map((each) => each.voice?.name)).toEqual(['British', 'Paris', 'Québec']);
  });

  it('falls back on the browser’s language, and has no voice when only online ones speak it', () => {
    vi.stubGlobal('navigator', { language: 'de-DE' });
    vi.stubGlobal('speechSynthesis', synthesis([voice('Online', 'de-DE', false, true)]));
    expect(browserSpeech.available()).toBe(false);
    vi.stubGlobal('speechSynthesis', synthesis([voice('Anna', 'de-DE')]));
    expect(browserSpeech.available()).toBe(true);
  });

  it('keeps the voice it chose until the voices change', () => {
    const speech = synthesis([voice('Ava', 'en-US')]);
    vi.stubGlobal('speechSynthesis', speech);
    browserSpeech.available('en');
    browserSpeech.available('en');
    expect(speech.getVoices).toHaveBeenCalledTimes(1);
    const forget = speech.addEventListener.mock.calls.find(([type]) => type === 'voiceschanged')?.[1] as
      (() => void) | undefined;
    forget?.();
    browserSpeech.available('en');
    expect(speech.getVoices).toHaveBeenCalledTimes(2);
  });

  it('stops what it reads, ends on an error, and stops when the page goes', () => {
    const speech = synthesis([voice('Ava', 'en-US')]);
    vi.stubGlobal('speechSynthesis', speech);
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    const first = vi.fn();
    const stop = browserSpeech.speak('First.', { lang: 'en', done: first });
    stop();
    expect(speech.cancel).toHaveBeenCalledTimes(1);
    speech.spoken[0]?.dispatchEvent(new Event('end'));
    expect(first).not.toHaveBeenCalled();
    const second = vi.fn();
    browserSpeech.speak('Second.', { lang: 'en', done: second });
    speech.spoken[1]?.dispatchEvent(new Event('error'));
    speech.speaking = false;
    expect(second).toHaveBeenCalledTimes(1);
    const third = vi.fn();
    browserSpeech.speak('Third.', { lang: 'en', done: third });
    globalThis.dispatchEvent(new Event('pagehide'));
    expect(third).toHaveBeenCalledTimes(1);
    expect(speech.cancel).toHaveBeenCalledTimes(2);
  });

  it('cancels speech already going before it reads', () => {
    const speech = synthesis([voice('Ava', 'en-US')]);
    speech.speaking = true;
    vi.stubGlobal('speechSynthesis', speech);
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    chosen('en');
    expect(speech.cancel).toHaveBeenCalledTimes(1);
  });

  it('forgets the voice it chose before a subscriber asks again', () => {
    const speech = synthesis([voice('Online', 'en-US', false)]);
    vi.stubGlobal('speechSynthesis', speech);
    const answers: boolean[] = [];
    browserSpeech.subscribe(() => answers.push(browserSpeech.available('en')));
    expect(browserSpeech.available('en')).toBe(false);
    speech.getVoices.mockReturnValue([voice('Ava', 'en-US')]);
    const [, changed] = speech.addEventListener.mock.calls[0] ?? [];
    (changed as () => void)();
    expect(answers).toEqual([true]);
  });

  it('listens for voices that arrive late', () => {
    const speech = synthesis([]);
    vi.stubGlobal('speechSynthesis', speech);
    const change = vi.fn();
    const stop = browserSpeech.subscribe(change);
    const [type, changed] = speech.addEventListener.mock.calls.at(-1) ?? [];
    expect(type).toBe('voiceschanged');
    (changed as () => void)();
    expect(change).toHaveBeenCalledTimes(1);
    stop();
    expect(speech.removeEventListener).toHaveBeenCalledWith('voiceschanged', changed);
  });
});
