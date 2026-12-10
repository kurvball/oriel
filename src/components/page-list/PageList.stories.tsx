import { PageList } from './PageList.tsx';

const GROUPS = [
  { pages: [{ id: 'overview', name: 'Overview' }] },
  {
    label: 'Top level',
    pages: [
      { id: 'area:basket', name: 'Basket', hint: 'apps/web/basket', count: 6 },
      { id: 'area:catalogue', name: 'Catalogue', hint: 'apps/web/catalogue', count: 11 },
    ],
  },
  {
    label: 'apps/web/checkout',
    mono: true,
    pages: [
      { id: 'area:checkout', name: 'Checkout', hint: 'apps/web/checkout', count: 9 },
      { id: 'area:steps', name: 'Checkout steps', hint: 'apps/web/checkout/steps', count: 14 },
      { id: 'area:card', name: 'Paying by card', hint: 'apps/web/checkout/card', count: 1 },
    ],
  },
  {
    label: 'Paths through the code',
    pages: [
      { id: 'path:pay', name: 'Paying for an order', hint: 'apps/web/checkout/submit.ts' },
      { id: 'path:search', name: 'Searching the catalogue', hint: 'apps/web/catalogue/search.ts' },
    ],
  },
];

export default {
  title: 'Oriel/PageList',
  component: PageList,
  args: { groups: GROUPS, current: 'overview', onPage: () => undefined },
};

export const Pages = {};

export const WithSections = {
  args: {
    current: 'area:checkout',
    onSection: () => undefined,
    sections: [
      { id: 'what', title: 'What it does' },
      { id: 'start', title: 'Where to start reading' },
      { id: 'watch', title: 'What to watch' },
    ],
  },
};

export const WithTools = {
  args: {
    tools: (
      <button type="button" data-oriel-button="plain">
        Write the pages again
      </button>
    ),
  },
};

export const InASection = { args: { level: 3 } };

export const Found = { args: { query: 'check' } };

export const NoneFound = { args: { query: 'invoice' } };

export const Empty = { args: { groups: [], current: undefined } };
