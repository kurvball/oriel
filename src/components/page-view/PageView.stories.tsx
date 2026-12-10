import { NodeMap } from '../node-map/index.ts';
import { PageView } from './PageView.tsx';

const PAGES = ['overview', 'area:basket', 'area:payments', 'path:pay'];

const SECTIONS = [
  {
    id: 'what',
    heading: 'What it does',
    blocks: [
      {
        kind: 'text',
        text: 'The basket keeps what the shopper picked. [`lines.ts`](apps/web/basket/lines.ts) adds and removes lines, and [`total.ts`](apps/web/basket/total.ts#L12) adds them up with the delivery and the discount.',
      },
    ],
  },
  {
    id: 'start',
    heading: 'Where to start reading',
    blocks: [
      {
        kind: 'text',
        text: 'Start at `totalOf` in [`total.ts`](apps/web/basket/total.ts#L12), then read how [Payments](area:payments) charges that total.',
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
        text: 'The discount is taken before the delivery, so a free delivery never lowers the discount.',
      },
    ],
  },
];

const LINKED = [
  {
    id: 'about',
    heading: 'About',
    blocks: [
      {
        kind: 'text',
        text: 'Read [where to start](#where-to-start-reading), [what to watch](#watch), [the rules](#rules) and [the second rules](#rules-1). [The shop](https://example.com/rules) keeps the rest, and [the old page](#history) is gone.',
      },
    ],
  },
  ...SECTIONS,
  { id: 'rules', heading: 'Rules', blocks: [{ kind: 'text', text: 'The delivery is free over 60.' }] },
  { id: 'gifts', heading: 'Rules!', blocks: [{ kind: 'text', text: 'Gifts are wrapped for free.' }] },
];

export default {
  title: 'Oriel/PageView',
  component: PageView,
  args: {
    title: 'Basket',
    trail: [
      { label: 'Overview', page: 'overview' },
      { label: 'apps/web/basket', mono: true },
    ],
    summary:
      'Holds what the shopper picked, and adds up its total in [`total.ts`](apps/web/basket/total.ts).',
    facts: ['Written from 4f2a9c1e on main.'],
    changed: [],
    sections: SECTIONS,
    pages: PAGES,
    onOpen: () => undefined,
  },
};

export const Page = {};

export const ReadOnly = { args: { onOpen: undefined } };

export const AtASection = { args: { section: 'start' } };

export const TopLevel = { args: { level: 1 } };

export const ChangedSince = {
  args: { changed: ['apps/web/basket/total.ts', 'apps/web/basket/lines.ts'] },
};

export const Overview = {
  args: {
    title: 'shop',
    trail: [],
    summary: 'A shop on the web: a catalogue, a basket, a checkout, and an API that writes the orders.',
    sections: [],
    links: [
      {
        id: 'paths',
        heading: 'Paths through the code',
        pages: [
          { id: 'path:pay', name: 'Paying for an order', summary: 'From the Pay button to the receipt.' },
          {
            id: 'path:search',
            name: 'Searching the catalogue',
            summary: 'From the search field to the results.',
          },
        ],
      },
    ],
  },
};

export const WithMap = {
  args: {
    sections: [],
    children: (
      <NodeMap
        nodes={[
          {
            id: 'review',
            title: 'review.tsx',
            detail: 'apps/web/checkout/steps/review.tsx',
            column: 0,
            outside: true,
          },
          { id: 'total', title: 'total.ts', detail: 'apps/web/basket/total.ts', column: 1, changed: true },
          { id: 'lines', title: 'lines.ts', detail: 'apps/web/basket/lines.ts', column: 1 },
          { id: 'money', title: 'money.ts', detail: 'packages/ui/money.ts', column: 2, outside: true },
        ]}
        edges={[
          { from: 'review', to: 'basket' },
          { from: 'basket', to: 'money' },
        ]}
        columns={[{ title: 'Used by' }, { id: 'basket', title: 'Basket', framed: true }, { title: 'Uses' }]}
        words={{ label: 'Map of Basket' }}
      />
    ),
  },
};

export const Loading = { args: { state: 'loading' } };

export const Failed = {
  args: { state: 'failed', why: 'the page was written at a commit this clone lacks.' },
};

export const SectionLinks = { args: { sections: LINKED } };

export const OpensLinks = { args: { sections: LINKED, onOpenLink: () => undefined } };
