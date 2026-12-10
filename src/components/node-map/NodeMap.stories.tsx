import { NodeMap } from './NodeMap.tsx';

const AREAS = [
  {
    id: 'checkout',
    title: 'Checkout',
    detail: '9 files',
    about: 'Takes a basket to a paid order: the address, the delivery, then the card.',
    column: 0,
  },
  {
    id: 'basket',
    title: 'Basket',
    detail: '6 files',
    about: 'Holds what the shopper picked, and adds up its total in `basket/total.ts`.',
    column: 1,
  },
  {
    id: 'payments',
    title: 'Payments',
    detail: '5 files',
    about: 'Charges a card, and retries it twice when the bank says to.',
    column: 1,
  },
  {
    id: 'catalogue',
    title: 'Catalogue',
    detail: '11 files',
    about: 'Every product, its price and its stock.',
    column: 2,
  },
  {
    id: 'orders',
    title: 'Orders API',
    detail: '7 files',
    about: 'Writes an order once it is paid, and emails the receipt.',
    column: 2,
  },
  {
    id: 'shared',
    title: 'Shared UI',
    detail: '14 files',
    about: 'Buttons, fields and the money format every screen uses.',
    column: 3,
  },
];

const AREA_EDGES = [
  { from: 'checkout', to: 'basket', weight: 12 },
  { from: 'checkout', to: 'payments', weight: 8 },
  { from: 'basket', to: 'catalogue', weight: 5 },
  { from: 'payments', to: 'orders', weight: 4 },
  { from: 'basket', to: 'shared', weight: 3 },
  { from: 'checkout', to: 'shared', weight: 7 },
  { from: 'orders', to: 'shared', weight: 1 },
];

const FILE = (path: string, about: string, more: object = {}) => ({
  id: path,
  title: path.slice(path.lastIndexOf('/') + 1),
  detail: path,
  about,
  column: 1,
  ...more,
});

const BASKET = [
  FILE('apps/web/basket/total.ts', 'Adds up the lines, the delivery and the discount.', { changed: true }),
  FILE('apps/web/basket/lines.ts', 'Adds, removes and counts what is in the basket.', { current: true }),
  FILE('apps/web/basket/store.ts', 'Keeps the basket between visits.'),
  FILE('apps/web/basket/total.test.ts', 'Checks the totals of three baskets.'),
];

const AROUND = [
  {
    id: 'by:review',
    title: 'review.tsx',
    detail: 'apps/web/checkout/steps/review.tsx',
    about: 'Shows the basket one last time before paying.',
    column: 0,
    outside: true,
  },
  {
    id: 'by:create',
    title: 'create.ts',
    detail: 'apps/api/orders/create.ts',
    about: 'Turns a paid basket into an order.',
    column: 0,
    outside: true,
  },
  {
    id: 'uses:price',
    title: 'price.ts',
    detail: 'apps/web/catalogue/price.ts · priceOf',
    about: 'The price of a product today.',
    column: 2,
    outside: true,
  },
  {
    id: 'uses:money',
    title: 'money.ts',
    detail: 'packages/ui/money.ts · formatMoney',
    about: 'Writes an amount in the shopper’s currency.',
    column: 2,
    outside: true,
  },
];

const AROUND_EDGES = [
  { from: 'by:review', to: 'basket' },
  { from: 'by:create', to: 'basket' },
  { from: 'basket', to: 'uses:price' },
  { from: 'basket', to: 'uses:money' },
];

const FRAMED = [{ title: 'Used by' }, { id: 'basket', title: 'Basket', framed: true }, { title: 'Uses' }];

const MANY = Array.from({ length: 14 }, (_, at) =>
  FILE(
    `apps/web/checkout/steps/step-${String(at + 1).padStart(2, '0')}.tsx`,
    `Step ${at + 1} of the checkout.`,
  ),
);

const CALLS = [
  {
    id: 'submit',
    title: 'submitOrder',
    detail: 'apps/web/checkout/submit.ts:12',
    about: 'Runs when the shopper presses Pay.',
    column: 0,
    row: 0,
  },
  {
    id: 'validate',
    title: 'validateBasket',
    detail: 'apps/web/basket/validate.ts:4',
    about: 'Refuses a basket whose stock ran out.',
    column: 1,
    row: 0,
  },
  {
    id: 'charge',
    title: 'chargeCard',
    detail: 'apps/web/payments/card/charge.ts:20',
    about: 'Asks the bank for the money.',
    column: 1,
    row: 1,
  },
  {
    id: 'retry',
    title: 'retryCharge',
    detail: 'apps/web/payments/card/retry.ts:8',
    about: 'Tries twice more, a second apart.',
    column: 2,
    row: 1,
  },
  {
    id: 'create',
    title: 'createOrder',
    detail: 'apps/api/orders/create.ts:31',
    about: 'Writes the order.',
    column: 1,
    row: 2,
  },
  {
    id: 'receipt',
    title: 'sendReceipt',
    detail: 'apps/api/orders/receipt.ts:3',
    about: 'Emails the receipt.',
    column: 2,
    row: 2,
  },
];

const CALL_EDGES = [
  { from: 'submit', to: 'validate' },
  { from: 'submit', to: 'charge' },
  { from: 'charge', to: 'retry' },
  { from: 'submit', to: 'create' },
  { from: 'create', to: 'receipt' },
];

export default {
  title: 'Oriel/NodeMap',
  component: NodeMap,
  args: {
    nodes: AREAS,
    edges: AREA_EDGES,
    columns: [{ title: 'Read first' }, {}, {}, { title: 'Underneath' }],
    lines: 'near',
    onOpen: () => undefined,
  },
};

export const Columns = {};

export const Focused = { args: { focused: 'basket' } };

export const FocusGone = { args: { focused: 'billing' } };

export const AllLines = { args: { lines: 'all' } };

export const AtFit = { args: { start: 'fit', lines: 'all' } };

export const Framed = {
  args: { nodes: [...AROUND, ...BASKET], edges: AROUND_EDGES, columns: FRAMED, lines: 'all' },
};

export const Calls = {
  args: { nodes: CALLS, edges: CALL_EDGES, columns: [{ title: 'Starts' }], lines: 'all' },
};

export const Stacked = {
  args: { nodes: [...AROUND, ...MANY], edges: AROUND_EDGES, columns: FRAMED, lines: 'all' },
};

export const StackOpened = {
  args: {
    nodes: [...AROUND, ...MANY],
    edges: AROUND_EDGES,
    columns: FRAMED,
    lines: 'all',
    opened: ['basket'],
  },
};

export const List = { args: { layout: 'list' } };

export const Loading = { args: { loading: true } };

export const Empty = { args: { nodes: [], edges: [] } };

export const TooBig = { args: { most: 4 } };
