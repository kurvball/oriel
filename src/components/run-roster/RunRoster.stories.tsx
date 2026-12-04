import { child, FORKED, LEAD, NOW, run } from '../../../test/fixtures/stories.ts';
import { RunRoster } from './RunRoster.tsx';

const working = [
  { ...LEAD, state: 'working' as const, ended: undefined },
  child('card', 'Build the gift message field', 'lead', {
    state: 'working',
    ended: undefined,
    activity: 'Editing apps/web/basket/gift.tsx',
  }),
  child('review', 'Review the gift message field', 'card', { state: 'waiting', ended: undefined }),
  child('invoice', 'Write the release notes', 'lead', { state: 'done' }),
];

export default {
  title: 'Oriel/RunRoster',
  component: RunRoster,
  args: { runs: working, waiting: { review: 'blocked' }, now: NOW, onSelect: () => {} },
};

export const Working = {};

export const AllDone = { args: { runs: FORKED, waiting: {} } };

export const OneFailed = {
  args: {
    runs: [
      FORKED[0],
      FORKED[1],
      { ...FORKED[2]!, state: 'failed' },
      run('other', 'Clean up the build folders', { state: 'done', ended: '2026-01-15T11:58:00Z' }),
    ],
    waiting: {},
  },
};

export const Empty = { args: { runs: [] } };
