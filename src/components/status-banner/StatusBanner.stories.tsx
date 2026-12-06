import { ago, NOW } from '../../../test/fixtures/stories.ts';
import { StatusBanner } from './StatusBanner.tsx';

export default {
  title: 'Oriel/StatusBanner',
  component: StatusBanner,
  args: {
    headline: 'Two agents build step 2',
    detail: 'The saved cart, then the price field',
    now: NOW,
    doing: [
      { id: 'cart', who: 'First agent', what: 'Saves the cart between visits', since: ago(4 * 60 + 12) },
      { id: 'price', who: 'Second agent', what: 'Tests the price field', since: ago(95) },
    ],
    next: ['Step 3: the reminder email', 'Step 4: the weekly report'],
  },
};

export const AtWork = {};

export const Open = { args: { defaultOpen: true } };

export const Quiet = {
  args: { headline: 'Waiting for your approval', detail: undefined, doing: [], next: [] },
};
