import { useId } from 'react';
import type { Ask as AskData } from '../../core/index.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { answerOf } from '../ask/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface DecidedWords {
  approved: string;
  declined: string;
  answered: string;
  withdrawn: string;
  open: string;
  by: (who: string) => string;
  change: string;
}

export const DECIDED_WORDS: DecidedWords = {
  approved: 'Approved',
  declined: 'Declined',
  answered: 'Answered',
  withdrawn: 'Withdrawn',
  open: 'Not decided yet',
  by: (who) => `by ${who}`,
  change: 'Change',
};

export interface DecidedProps {
  ask: AskData;
  onChange?: (id: string) => void;
  words?: Partial<DecidedWords>;
}

export function Decided({ ask, onChange, words }: DecidedProps) {
  const said = useWords('Decided', DECIDED_WORDS, words);
  const saysId = useId();
  const choice = ask.choices.find((each) => each.id === ask.answer?.choice);
  const outcome =
    ask.state === 'open'
      ? 'open'
      : ask.state === 'withdrawn'
        ? 'withdrawn'
        : choice?.intent === 'approve'
          ? 'approved'
          : choice?.intent === 'decline'
            ? 'declined'
            : 'answered';
  return (
    <div data-slot="decided" data-outcome={outcome}>
      <span data-slot="decided-mark" aria-hidden="true" />
      <span data-slot="decided-outcome">{said[outcome]}</span>
      <span data-slot="decided-says" id={saysId}>
        {ask.says}
      </span>
      {ask.answer && (
        <span data-slot="decided-answer">
          {answerOf(ask)} <span data-slot="decided-by">{said.by(ask.answer.by)}</span>
        </span>
      )}
      {onChange && ask.state === 'answered' && (
        <OrielButton
          slot="decided-change"
          look="quiet"
          aria-describedby={saysId}
          onClick={() => onChange(ask.id)}
        >
          {said.change}
        </OrielButton>
      )}
    </div>
  );
}
