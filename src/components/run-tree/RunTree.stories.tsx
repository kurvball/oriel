import { child, FORKED, LEAD } from '../../../test/fixtures/stories.ts';
import { RunTree } from './RunTree.tsx';

export default {
  title: 'Oriel/RunTree',
  component: RunTree,
  args: { runs: FORKED, layout: 'tree', onSelect: () => {} },
};

export const OneFork = { args: { runs: [LEAD, child('card', 'Read the card checkout', 'lead')] } };

export const JoinAll = {};

export const JoinEach = {
  args: {
    runs: [
      LEAD,
      child('card', 'Read the card checkout', 'lead', { quorum: 'each' }),
      child('invoice', 'Read the invoice checkout', 'lead', { quorum: 'each' }),
    ],
  },
};

export const JoinNone = {
  args: {
    runs: [
      ...FORKED,
      child('review', 'Leave comments on the notes', 'lead', { quorum: 'none', group: 'lead:g2' }),
    ],
  },
};

export const NestedFork = {
  args: {
    runs: [
      ...FORKED,
      child('tests', 'Run the card tests', 'card'),
      child('docs', 'Check the card docs', 'card'),
      child('later', 'Write the comparison', 'lead', { group: 'lead:g2' }),
    ],
  },
};

export const WaitingBranch = {
  args: {
    runs: [
      { ...LEAD, state: 'waiting' },
      child('card', 'Read the card checkout', 'lead'),
      child('invoice', 'Read the invoice checkout', 'lead', { state: 'waiting', ended: undefined }),
    ],
  },
};

export const FailedBranch = {
  args: {
    runs: [
      LEAD,
      child('card', 'Read the card checkout', 'lead'),
      child('invoice', 'Read the invoice checkout', 'lead', { state: 'failed' }),
    ],
  },
};

export const Narrow = { args: { layout: 'list' } };
