import { NOW, RUNS } from '../../../test/fixtures/stories.ts';
import { RunRow } from './RunRow.tsx';

export default {
  title: 'Oriel/RunRow',
  component: RunRow,
  args: { run: RUNS[1], now: NOW, onSelect: () => {} },
};

export const Working = {};

export const Waiting = { args: { run: RUNS[0], waiting: 'blocked', subAgents: 2 } };

export const Done = { args: { run: RUNS[2] } };

export const Failed = { args: { run: RUNS[3] } };

export const Selected = { args: { selected: true } };

export const Nested = {
  args: { run: { ...RUNS[1]!, id: 'child', title: 'Read the card checkout', parent: 'coupons' }, depth: 1 },
};
