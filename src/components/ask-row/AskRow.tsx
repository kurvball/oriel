import type { Ask as AskData } from '../../core/index.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import type { AskAnswer } from '../ask/index.ts';
import { answerOf } from '../ask/index.ts';
import { Elapsed } from '../elapsed/index.ts';
import { StatusWord } from '../status-word/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface AskRowWords {
  open: (from: string) => string;
  answered: (answer: string) => string;
  withdrawn: string;
}

export const ASK_ROW_WORDS: AskRowWords = {
  open: (from) => `Open ${from}'s ask`,
  answered: (answer) => `Answered: ${answer}`,
  withdrawn: 'Withdrawn',
};

export interface AskRowProps {
  ask: AskData;
  run?: string;
  now?: number;
  onOpen?: (id: string) => void;
  onAnswer?: (answer: AskAnswer) => void;
  words?: Partial<AskRowWords>;
}

const SHORT = new Set([
  'e.g',
  'i.e',
  'etc',
  'vs',
  'cf',
  'approx',
  'mr',
  'mrs',
  'ms',
  'dr',
  'st',
  'no',
  'fig',
]);

export function firstSentence(text: string): string {
  for (const end of text.matchAll(/[.!?](?=\s|$)/g)) {
    const at = end.index;
    const word = /(\S+)$/.exec(text.slice(Math.max(0, at - 40), at))?.[1] ?? '';
    const next = /^\s*(\S)/.exec(text.slice(at + 1, at + 41))?.[1];
    const short = end[0] === '.' && (SHORT.has(word.toLowerCase()) || /^\p{L}$/u.test(word));
    if (!short && (next === undefined || !/\p{Ll}/u.test(next))) return text.slice(0, at + 1);
  }
  return text;
}

export function AskRow({ ask, run, now, onOpen, onAnswer, words }: AskRowProps) {
  const said = useWords('AskRow', ASK_ROW_WORDS, words);
  const pick = ask.choices[0];
  const live = ask.state === 'open';
  const quick = live && pick && onAnswer && !ask.risk && !ask.command;
  const says = firstSentence(ask.says);
  return (
    <div data-slot="ask-row" data-state={ask.state} data-waiting={ask.waiting}>
      <StatusWord status={live ? ask.waiting : ask.state === 'answered' ? 'done' : 'stopped'} />
      <span data-slot="ask-row-from">{ask.from}</span>
      {run && <span data-slot="ask-row-run">{run}</span>}
      {onOpen ? (
        <button
          type="button"
          data-slot="ask-row-says"
          aria-label={`${said.open(ask.from)}: ${says}`}
          onClick={() => onOpen(ask.id)}
        >
          {says}
        </button>
      ) : (
        <span data-slot="ask-row-says">{says}</span>
      )}
      {live && <Elapsed from={ask.asked} now={now} />}
      {ask.state === 'answered' && (
        <span data-slot="ask-row-answer">{said.answered(answerOf(ask) ?? '')}</span>
      )}
      {ask.state === 'withdrawn' && <span data-slot="ask-row-answer">{said.withdrawn}</span>}
      {quick && (
        <OrielButton
          slot="ask-row-pick"
          look="primary"
          data-intent={pick.intent}
          onClick={() => onAnswer({ choice: pick.id })}
        >
          {pick.label}
        </OrielButton>
      )}
    </div>
  );
}
