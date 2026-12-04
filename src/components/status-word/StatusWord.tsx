import type { AskWaiting, RunState } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export type Status = RunState | AskWaiting;

export interface StatusWordWords {
  statuses: Record<Status, string>;
}

export const STATUS_WORD_WORDS: StatusWordWords = {
  statuses: {
    working: 'Working',
    waiting: 'Waiting on you',
    done: 'Done',
    failed: 'Failed',
    stopped: 'Stopped',
    blocked: 'Blocked',
    'going-ahead': 'Going ahead',
    'your-call': 'Your call',
  },
};

export interface StatusWordProps {
  status: Status;
  label?: string;
  words?: Partial<StatusWordWords>;
}

export function StatusWord({ status, label, words }: StatusWordProps) {
  const statuses = useWords('StatusWord', STATUS_WORD_WORDS, words).statuses;
  return (
    <span data-slot="status-word" data-status={status}>
      <span data-slot="status-word-mark" aria-hidden="true" />
      <span data-slot="status-word-label">{label ?? statuses[status]}</span>
    </span>
  );
}
