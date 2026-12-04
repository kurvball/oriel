import { Failure } from './Failure.tsx';

export default {
  title: 'Oriel/Failure',
  component: Failure,
  args: {
    kind: 'transient',
    reason: 'The connection dropped while the reply was being written.',
    onRetry: () => {},
  },
};

export const Transient = {};

export const Deterministic = {
  args: { kind: 'deterministic', reason: 'The file it needs, apps/web/basket/total.ts, no longer exists.' },
};

export const StoppedByYou = { args: { kind: 'stopped', reason: 'You stopped it after 42s.' } };

export const LimitReached = {
  args: { kind: 'limit', reason: "This run used the hour's allowance.", onRetry: undefined },
};
