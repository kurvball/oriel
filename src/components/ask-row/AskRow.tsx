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
}

export const ASK_ROW_WORDS: AskRowWords = {
  open: (from) => `Open ${from}'s ask`,
  answered: (answer) => `Answered: ${answer}`,
};

export interface AskRowProps {
  ask: AskData;
  run?: string;
  now?: number;
  onOpen?: (id: string) => void;
  onAnswer?: (answer: AskAnswer) => void;
  words?: Partial<AskRowWords>;
}

const firstSentence = (text: string): string => /^.*?[.!?](?=\s|$)/s.exec(text)?.[0] ?? text;

export function AskRow({ ask, run, now, onOpen, onAnswer, words }: AskRowProps) {
  const said = useWords('AskRow', ASK_ROW_WORDS, words);
  const pick = ask.choices[0];
  const live = ask.state === 'open';
  return (
    <div data-slot="ask-row" data-state={ask.state} data-waiting={ask.waiting}>
      <StatusWord status={live ? ask.waiting : ask.state === 'answered' ? 'done' : 'stopped'} />
      <span data-slot="ask-row-from">{ask.from}</span>
      {run && <span data-slot="ask-row-run">{run}</span>}
      {onOpen ? (
        <button
          type="button"
          data-slot="ask-row-says"
          aria-label={`${said.open(ask.from)}: ${firstSentence(ask.says)}`}
          onClick={() => onOpen(ask.id)}
        >
          {firstSentence(ask.says)}
        </button>
      ) : (
        <span data-slot="ask-row-says">{firstSentence(ask.says)}</span>
      )}
      {live ? (
        <Elapsed from={ask.asked} now={now} />
      ) : (
        <span data-slot="ask-row-answer">{said.answered(answerOf(ask) ?? '')}</span>
      )}
      {live && pick && onAnswer && (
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
