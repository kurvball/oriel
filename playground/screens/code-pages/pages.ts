import type { MapColumn, MapEdge, MapNode, PageGroup, SourceNote, TreeFile } from '@kurvball/oriel';
import type { Section } from '@kurvball/oriel/core';

export interface ShownPage {
  id: string;
  name: string;
  trail: { label: string; page?: string; mono?: boolean }[];
  summary: string;
  nodes: MapNode[];
  edges: MapEdge[];
  columns: MapColumn[];
  lines: 'all' | 'near';
  sections: Section[];
  links?: { id: string; heading: string; pages: { id: string; name: string; summary?: string }[] }[];
}

export interface ShownFile {
  text?: string;
  language?: string;
  state?: 'text' | 'withheld' | 'binary';
  summary?: string;
  notes?: SourceNote[];
}

const OVERVIEW = { label: 'Overview', page: 'overview' };

const file = (path: string, about: string, column = 1, more: Partial<MapNode> = {}): MapNode => ({
  id: path,
  title: path.slice(path.lastIndexOf('/') + 1),
  detail: path,
  about,
  column,
  ...more,
});

export const PAGES: ShownPage[] = [
  {
    id: 'overview',
    name: 'shop',
    trail: [],
    summary: 'A shop on the web: a catalogue, a basket, a checkout, and an API that writes the orders.',
    nodes: [
      {
        id: 'area:checkout',
        title: 'Checkout',
        detail: '2 files',
        about: 'Takes a basket to a paid order.',
        column: 0,
      },
      {
        id: 'area:basket',
        title: 'Basket',
        detail: '3 files',
        about: 'Holds what the shopper picked.',
        column: 1,
      },
      { id: 'area:payments', title: 'Payments', detail: '1 file', about: 'Charges a card.', column: 1 },
      {
        id: 'area:ui',
        title: 'Shared UI',
        detail: '1 file',
        about: 'The money format every screen uses.',
        column: 2,
      },
    ],
    edges: [
      { from: 'area:checkout', to: 'area:basket', weight: 9 },
      { from: 'area:checkout', to: 'area:payments', weight: 4 },
      { from: 'area:basket', to: 'area:ui', weight: 2 },
      { from: 'area:payments', to: 'area:ui', weight: 1 },
    ],
    columns: [{ title: 'Read first' }, {}, { title: 'Underneath' }],
    lines: 'near',
    sections: [],
    links: [
      {
        id: 'paths',
        heading: 'Paths through the code',
        pages: [
          { id: 'path:pay', name: 'Paying for an order', summary: 'From the Pay button to the receipt.' },
        ],
      },
    ],
  },
  {
    id: 'area:basket',
    name: 'Basket',
    trail: [OVERVIEW, { label: 'apps/web/basket', mono: true }],
    summary:
      'Holds what the shopper picked, and adds up its total in [`total.ts`](apps/web/basket/total.ts).',
    nodes: [
      file('apps/web/checkout/review.tsx', 'Shows the basket one last time.', 0, { outside: true }),
      file('apps/web/basket/total.ts', 'Adds up the lines, the delivery and the discount.', 1, {
        changed: true,
      }),
      file('apps/web/basket/lines.ts', 'Adds, removes and counts what is in the basket.'),
      file('apps/web/basket/README.md', 'What the basket is for.'),
      file('packages/ui/money.ts', 'Writes an amount in the shopper’s currency.', 2, { outside: true }),
    ],
    edges: [
      { from: 'apps/web/checkout/review.tsx', to: 'basket' },
      { from: 'basket', to: 'packages/ui/money.ts' },
    ],
    columns: [{ title: 'Used by' }, { id: 'basket', title: 'Basket', framed: true }, { title: 'Uses' }],
    lines: 'all',
    sections: [
      {
        id: 'start',
        heading: 'Where to start reading',
        blocks: [
          {
            kind: 'text',
            text: 'Start at `totalOf` in [`total.ts`](apps/web/basket/total.ts#L10), then read how [Payments](area:payments) charges it.',
          },
        ],
      },
      {
        id: 'watch',
        heading: 'What to watch',
        blocks: [
          {
            kind: 'callout',
            tone: 'warning',
            text: 'The discount comes off before the delivery is added.',
          },
        ],
      },
    ],
  },
  {
    id: 'area:checkout',
    name: 'Checkout',
    trail: [OVERVIEW, { label: 'apps/web/checkout', mono: true }],
    summary: 'Takes a basket to a paid order.',
    nodes: [
      file('apps/web/checkout/submit.ts', 'Runs when the shopper presses Pay.'),
      file('apps/web/checkout/review.tsx', 'Shows the basket one last time.'),
    ],
    edges: [{ from: 'checkout', to: 'area:basket' }],
    columns: [{}, { id: 'checkout', title: 'Checkout', framed: true }],
    lines: 'all',
    sections: [],
  },
  {
    id: 'area:payments',
    name: 'Payments',
    trail: [OVERVIEW, { label: 'apps/web/payments', mono: true }],
    summary: 'Charges a card, and tries twice more when the bank says to.',
    nodes: [file('apps/web/payments/charge.ts', 'Asks the bank for the money.')],
    edges: [],
    columns: [{}, { id: 'payments', title: 'Payments', framed: true }],
    lines: 'all',
    sections: [],
  },
  {
    id: 'area:ui',
    name: 'Shared UI',
    trail: [OVERVIEW, { label: 'packages/ui', mono: true }],
    summary: 'The money format every screen uses.',
    nodes: [file('packages/ui/money.ts', 'Writes an amount in the shopper’s currency.')],
    edges: [],
    columns: [{}, { id: 'ui', title: 'Shared UI', framed: true }],
    lines: 'all',
    sections: [],
  },
  {
    id: 'path:pay',
    name: 'Paying for an order',
    trail: [OVERVIEW, { label: 'apps/web/checkout/submit.ts', mono: true }],
    summary: 'From the Pay button to the receipt.',
    nodes: [
      file('apps/web/checkout/submit.ts', 'Runs when the shopper presses Pay.', 0, {
        title: 'submitOrder',
        row: 0,
      }),
      file('apps/web/basket/total.ts', 'Adds up what to charge.', 1, { title: 'totalOf', row: 0 }),
      file('apps/web/payments/charge.ts', 'Asks the bank for the money.', 1, { title: 'chargeCard', row: 1 }),
    ],
    edges: [
      { from: 'apps/web/checkout/submit.ts', to: 'apps/web/basket/total.ts' },
      { from: 'apps/web/checkout/submit.ts', to: 'apps/web/payments/charge.ts' },
    ],
    columns: [{ title: 'Starts' }],
    lines: 'all',
    sections: [],
  },
];

export const GROUPS: PageGroup[] = [
  { pages: [{ id: 'overview', name: 'Overview' }] },
  {
    label: 'Areas',
    pages: [
      { id: 'area:basket', name: 'Basket', hint: 'apps/web/basket', count: 3 },
      { id: 'area:checkout', name: 'Checkout', hint: 'apps/web/checkout', count: 2 },
      { id: 'area:payments', name: 'Payments', hint: 'apps/web/payments', count: 1 },
      { id: 'area:ui', name: 'Shared UI', hint: 'packages/ui', count: 1 },
    ],
  },
  {
    label: 'Paths through the code',
    pages: [{ id: 'path:pay', name: 'Paying for an order', hint: 'apps/web/checkout/submit.ts' }],
  },
];

const TOTAL = `import { formatMoney } from '../../../packages/ui/money.ts';
import type { Basket, Line } from './lines.ts';

export const DELIVERY = 4.5;

export function lineTotal(line: Line): number {
  return line.price * line.count;
}

export function totalOf(basket: Basket, discount = 0): number {
  const lines = basket.lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const delivery = lines > 60 ? 0 : DELIVERY;
  return Math.max(0, lines - discount) + delivery;
}

export const shownTotal = (basket: Basket): string => formatMoney(totalOf(basket));
`;

export const FILES: Record<string, ShownFile> = {
  'apps/web/basket/total.ts': {
    text: TOTAL,
    language: 'ts',
    summary: 'Adds up a basket: its lines, the discount and the delivery.',
    notes: [
      { start: 6, end: 8, title: 'lineTotal', text: 'The price of one line, times how many.' },
      {
        start: 10,
        end: 14,
        title: 'totalOf',
        text: 'Adds up the lines, takes off the discount, then adds the delivery, free over 60.',
      },
      { start: 16, end: 16, title: 'shownTotal', text: 'The total, written as money.' },
    ],
  },
  'apps/web/basket/README.md': {
    text: '# Basket\n\nKeeps what the shopper picked. Start with [the totals](total.ts#L10).\n',
    language: 'md',
    summary: 'What the basket is for.',
  },
  'apps/web/basket/lines.ts': {
    text: 'export interface Line {\n  sku: string;\n  price: number;\n  count: number;\n}\n\nexport interface Basket {\n  lines: Line[];\n}\n',
    language: 'ts',
    summary: 'The shape of a basket and its lines.',
  },
  'apps/web/checkout/submit.ts': {
    text: "import { totalOf } from '../basket/total.ts';\nimport { chargeCard } from '../payments/charge.ts';\n\nexport async function submitOrder(basket, card) {\n  return chargeCard(card, totalOf(basket));\n}\n",
    language: 'ts',
    summary: 'Runs when the shopper presses Pay.',
    notes: [
      { start: 4, end: 6, title: 'submitOrder', text: 'Adds up the basket and charges the card for it.' },
    ],
  },
  'apps/web/checkout/review.tsx': {
    text: "import { shownTotal } from '../basket/total.ts';\n\nexport const Review = ({ basket }) => <p>{shownTotal(basket)}</p>;\n",
    language: 'tsx',
    summary: 'Shows the basket one last time.',
  },
  'apps/web/payments/charge.ts': {
    text: 'export async function chargeCard(card, amount) {\n  return { card, amount, paid: true };\n}\n',
    language: 'ts',
    summary: 'Asks the bank for the money.',
    notes: [
      { start: 1, end: 3, title: 'chargeCard', text: 'Charges the card, and says whether the bank paid.' },
    ],
  },
  'packages/ui/money.ts': {
    text: 'export const formatMoney = (amount: number): string => `£${amount.toFixed(2)}`;\n',
    language: 'ts',
    summary: 'Writes an amount in the shopper’s currency.',
  },
  '.env.production': { state: 'withheld' },
  'apps/web/public/logo.png': { state: 'binary' },
};

export const TREE: TreeFile[] = [
  { path: 'apps/web/basket/total.ts', changed: true },
  { path: 'apps/web/basket/lines.ts' },
  { path: 'apps/web/basket/README.md' },
  { path: 'apps/web/checkout/submit.ts' },
  { path: 'apps/web/checkout/review.tsx' },
  { path: 'apps/web/payments/charge.ts' },
  { path: 'apps/web/public/logo.png' },
  { path: 'packages/ui/money.ts' },
  { path: '.env.production', withheld: true },
];
