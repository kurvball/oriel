import { ProseDiff } from './ProseDiff.tsx';

const BEFORE = 'Gift messages at checkout.';

export default {
  title: 'Oriel/ProseDiff',
  component: ProseDiff,
  args: { before: BEFORE, after: 'Gift messages at checkout, up to 200 characters.' },
};

export const Inserted = {};

export const Deleted = { args: { before: 'Gift messages at checkout, for every order.', after: BEFORE } };

export const Replaced = { args: { after: 'Gift notes at checkout.' } };

export const Unchanged = { args: { after: BEFORE } };

export const Paragraphs = {
  args: {
    before: 'Gift messages at checkout.\n\nPercentage coupons now take their share of the basket.',
    after:
      'Gift messages at checkout, up to 200 characters.\n\nSaved baskets come back after you sign in.\n\nPercentage coupons now take their share of the basket.',
  },
};
