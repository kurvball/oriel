import { NotificationCard } from './NotificationCard.tsx';

export default {
  title: 'Oriel/NotificationCard',
  component: NotificationCard,
  args: {
    app: 'Agent desk',
    title: 'Saved carts',
    text: 'Approve step 2’s plan',
    waits: 'Step 3 waits on it',
    time: '9:03',
    at: '2026-01-15T09:03:00Z',
    onFollow: () => undefined,
    onDismiss: () => undefined,
  },
};

export const Needs = {};

export const Unavailable = {
  args: { unavailable: 'This work was closed on another computer.' },
};

export const Plain = {
  args: { waits: undefined, time: undefined, at: undefined, onFollow: undefined, onDismiss: undefined },
};

export const NothingToFollow = {
  args: { onFollow: undefined },
};

export const LongWords = {
  args: {
    title: 'feat/checkout-promo-codes-for-returning-guests-with-saved-carts',
    text: 'Approve https://example.test/plans/checkout-promo-codes/step-2',
  },
};
