import { TryList } from './TryList.tsx';

export default {
  title: 'Oriel/TryList',
  component: TryList,
  args: {
    current: 'declined',
    onPick: () => undefined,
    tries: [
      { id: 'guest', name: 'A guest checks out', kind: 'flow', verdict: 'said', works: true },
      { id: 'page', name: 'The one-page checkout', kind: 'flow', verdict: 'said', works: false },
      { id: 'declined', name: 'A declined card', kind: 'flow', verdict: 'unsaid', works: null },
      { id: 'promo', name: 'A promo code', kind: 'flow', verdict: 'fails' },
    ],
  },
};

export const Tries = {};

export const NoneTried = {
  args: {
    current: 'guest',
    tries: [
      { id: 'guest', name: 'A guest checks out' },
      { id: 'orders', name: 'The orders API, as a guest', kind: 'call' },
    ],
  },
};
