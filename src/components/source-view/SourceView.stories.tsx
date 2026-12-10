import { SourceView } from './SourceView.tsx';

const CODE =
  [
    "import { priceOf } from '../catalogue/price.ts';",
    "import type { Basket, Line } from './lines.ts';",
    '',
    'export const DELIVERY = 4.5;',
    '',
    'export function lineTotal(line: Line): number {',
    '  return priceOf(line.product) * line.count;',
    '}',
    '',
    'export function totalOf(basket: Basket, discount = 0): number {',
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

Keeps what the shopper picked. Start with [the totals](total.ts#L10), and see [the lines](./lines.ts).

- Totals are in the shopper's currency.
- The delivery is free over 60.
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
