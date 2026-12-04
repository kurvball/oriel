import { ANSWERED, ASKED, NOW, STEPS, turn } from '../../../test/fixtures/stories.ts';
import { Thread } from './Thread.tsx';

export default {
  title: 'Oriel/Thread',
  component: Thread,
  args: { turns: [ASKED, ANSWERED], now: NOW, paced: false, markdown: 'full', following: true },
};

export const Empty = { args: { turns: [] } };

export const Conversation = {};

export const Streaming = {
  args: {
    turns: [
      ASKED,
      turn('t2', {
        state: 'streaming',
        text: "The total subtracts a coupon's amount",
        steps: STEPS.slice(0, 3),
        ended: undefined,
      }),
    ],
    onStop: () => {},
  },
};

export const AwayFromLatest = { args: { following: false } };
