import { ASKS, NOW, RUNS } from '../../../test/fixtures/stories.ts';
import { AskList } from './AskList.tsx';

export default {
  title: 'Oriel/AskList',
  component: AskList,
  args: { asks: ASKS, runs: RUNS, now: NOW, onOpen: () => {}, onAnswer: () => {} },
};

export const Grouped = {};

export const OneGroup = { args: { asks: ASKS.filter((each) => each.waiting === 'blocked') } };

export const Empty = { args: { asks: [] } };
