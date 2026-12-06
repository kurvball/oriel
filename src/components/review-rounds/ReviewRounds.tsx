import { CheckMark, CloseMark, ReplyMark } from '../../primitives/icons.tsx';
import { useWords } from '../../primitives/words.tsx';

export type RoundOutcome = 'passed' | 'back' | 'now' | 'stopped';

export interface ReviewRound {
  outcome: RoundOutcome;
  said?: string;
}

export interface ReviewRoundsWords {
  label: (title: string) => string;
  round: (number: number, outcome: string) => string;
  outcomes: Record<RoundOutcome, string>;
  used: (used: number, limit: number) => string;
  none: string;
}

export const REVIEW_ROUNDS_WORDS: ReviewRoundsWords = {
  label: (title) => `${title}: its rounds`,
  round: (number, outcome) => `Round ${number} · ${outcome}`,
  outcomes: { passed: 'Passed', back: 'Sent back', now: 'Under way', stopped: 'Stopped' },
  used: (used, limit) => `${used} of ${limit} ${limit === 1 ? 'round' : 'rounds'}`,
  none: 'No rounds yet',
};

export interface ReviewRoundsProps {
  title: string;
  rounds: ReviewRound[];
  limit?: number;
  words?: Partial<ReviewRoundsWords>;
}

export function ReviewRounds({ title, rounds, limit, words }: ReviewRoundsProps) {
  const said = useWords('ReviewRounds', REVIEW_ROUNDS_WORDS, words);
  const last = rounds.at(-1)?.outcome;
  return (
    <div data-slot="review-rounds" data-outcome={last}>
      {limit !== undefined && limit > 0 && rounds.length > 0 && (
        <p data-slot="review-rounds-used">{said.used(rounds.length, limit)}</p>
      )}
      {rounds.length === 0 ? (
        <p data-slot="review-rounds-none">{said.none}</p>
      ) : (
        <ol data-slot="review-rounds-list" aria-label={said.label(title)}>
          {rounds.map((round, at) => (
            <li key={at} data-slot="review-round" data-outcome={round.outcome}>
              <span data-slot="review-round-mark">
                {round.outcome === 'passed' && <CheckMark />}
                {round.outcome === 'back' && <ReplyMark />}
                {round.outcome === 'stopped' && <CloseMark />}
                {round.outcome === 'now' && <span data-slot="review-round-now" />}
              </span>
              <span data-slot="review-round-words">
                <span data-slot="review-round-name">{said.round(at + 1, said.outcomes[round.outcome])}</span>
                {round.said && ' '}
                {round.said && <span data-slot="review-round-said">{round.said}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
