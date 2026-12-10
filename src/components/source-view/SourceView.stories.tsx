import { HostProvider } from '../../primitives/host.tsx';
import { SourceView, type SourceViewProps } from './SourceView.tsx';

const CODE =
  [
    "import { priceOf } from '../catalogue/price.ts';",
    "import type { Basket, Line } from './lines.ts';",
    '',
    'const DELIVERY = 4.5;',
    '',
    'function lineTotal(line: Line): number {',
    '  return priceOf(line.product) * line.count;',
    '}',
    '',
    'function totalOf(basket: Basket, discount = 0): number {',
    '  const lines = basket.lines.reduce((sum, line) => sum + lineTotal(line), 0);',
    '  const delivery = lines > 60 ? 0 : DELIVERY;',
    '  return Math.max(0, lines - discount) + delivery;',
    '}',
  ].join('\n') + '\n';

const KEYWORDS = new Set(['import', 'from', 'type', 'export', 'const', 'function', 'return']);

const tokenOf = (part: string): string | undefined =>
  KEYWORDS.has(part)
    ? 'token-keyword'
    : part.startsWith("'")
      ? 'token-string'
      : /^\d/.test(part)
        ? 'token-constant'
        : undefined;

const HIGHLIGHTED = {
  lines: CODE.replace(/\n$/, '')
    .split('\n')
    .map((line) =>
      line
        .split(/('[^']*'|\b\d+(?:\.\d+)?\b|\b[a-z]+\b)/)
        .filter((part) => part !== '')
        .map((part) => ({ text: part, token: tokenOf(part) })),
    ),
};

const NOTES = [
  {
    start: 6,
    end: 8,
    title: 'lineTotal',
    text: 'The price of one line: the product’s price today, times how many.',
  },
  {
    start: 10,
    end: 14,
    title: 'totalOf',
    text: 'Adds up the lines, takes off the discount, then adds the delivery, which is free over 60.',
  },
];

const README = `# Basket

Keeps what the shopper picked. Start with [the totals](total.ts#L10-L14), and see [the lines](./lines.ts). The rules are on [the shop's site](https://example.com/rules), and [the list below](#rules) sums them up.

![The basket screen](https://example.com/basket.png)

- Totals are in the shopper's currency.
- The delivery is free over 60.
`;

const HEADED = `# Basket

Read [the rules](#rules), [the rules for gifts](#rules-1), [how it adds up](#totals--delivery), [the note](#a-note-on-currency), [the steps](#keep-the-basket) or [the old name](#rules-2). See [the shop's site](https://example.com/rules).

## Rules

The delivery is free over 60.

> ## A note on currency
>
> Totals are in the shopper's currency.

- ## Keep the basket
  Lines stay until the shopper empties it.

## Rules

Gifts are wrapped for free.

## Totals &amp; delivery

The discount is taken before the delivery.
`;

export default {
  title: 'Oriel/SourceView',
  component: SourceView,
  args: {
    path: 'apps/web/basket/total.ts',
    text: CODE,
    language: 'ts',
    summary: 'Adds up a basket: its lines, the discount and the delivery.',
    notes: NOTES,
    onOpenFile: () => undefined,
  },
};

export const Notes = { args: { highlighted: HIGHLIGHTED, line: 12 } };

export const Plain = { args: { notes: [], summary: undefined } };

export const Changed = { args: { changed: true } };

export const Truncated = { args: { truncated: true } };

export const Markdown = {
  args: { path: 'apps/web/basket/README.md', text: README, language: 'md', markdown: true, notes: [] },
};

export const MarkdownSource = {
  args: {
    path: 'apps/web/basket/README.md',
    text: README,
    language: 'md',
    markdown: true,
    source: true,
    notes: [],
  },
};

export const Loading = { args: { state: 'loading', text: undefined } };

export const Failed = { args: { state: 'failed', text: undefined, why: 'the commit is gone.' } };

export const Missing = { args: { state: 'missing', text: undefined } };

export const Binary = { args: { path: 'apps/web/public/logo.png', state: 'binary', text: undefined } };

export const TooLarge = { args: { path: 'data/catalogue.json', state: 'large', text: undefined } };

export const Withheld = { args: { path: '.env.production', state: 'withheld', text: undefined } };

export const Empty = { args: { path: 'apps/web/basket/index.ts', text: '', summary: undefined, notes: [] } };

export const MarkdownReadOnly = {
  args: {
    path: 'apps/web/basket/README.md',
    text: README,
    language: 'md',
    markdown: true,
    notes: [],
    onOpenFile: undefined,
  },
};

export const Range = { args: { highlighted: HIGHLIGHTED, line: 10, end: 14 } };

export const NoSuchLine = { args: { line: 40 } };

export const NotesOutside = {
  args: {
    notes: [...NOTES, { start: 30, end: 34, title: 'shownTotal', text: 'Rounds the total for the screen.' }],
  },
};

export const NoText = { args: { text: undefined, summary: undefined, notes: [] } };

export const TooLongToHighlight = {
  args: { highlightUpTo: 200 },
  render: (args: Record<string, unknown>) => (
    <HostProvider host={{ highlighter: () => HIGHLIGHTED }}>
      <SourceView {...(args as unknown as SourceViewProps)} />
    </HostProvider>
  ),
};

export const PastTheCut = { args: { truncated: true, line: 40 } };

export const InSource = {
  args: {
    path: 'apps/web/basket/README.md',
    text: README,
    language: 'md',
    markdown: true,
    notes: [],
    line: 3,
  },
};

export const HeadingLinks = {
  args: { path: 'apps/web/basket/README.md', text: HEADED, language: 'md', markdown: true, notes: [] },
};

export const OpensLinks = {
  args: {
    path: 'apps/web/basket/README.md',
    text: HEADED,
    language: 'md',
    markdown: true,
    notes: [],
    onOpenLink: () => undefined,
  },
};
