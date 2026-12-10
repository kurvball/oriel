import type { MarkdownLink } from '../../primitives/host.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { Markdown } from './Markdown.tsx';

const FULL = [
  '## Why the total is wrong',
  '',
  "The total subtracts a coupon's **amount** even when the coupon is a *percentage*. See the [coupon rules](https://example.com/coupons).",
  '',
  '| Coupon | Basket | Takes off |',
  '| --- | --- | --- |',
  '| 10% | 40.00 | 4.00 |',
  '| 5.00 | 40.00 | 5.00 |',
  '',
  '- [x] Read the total',
  '- [ ] Fix the percentage case',
  '',
  '```ts',
  'return sum(items) - discountOf(coupon, sum(items));',
  '```',
].join('\n');

export default {
  title: 'Oriel/Markdown',
  component: Markdown,
  args: { text: FULL, profile: 'safe' },
};

export const Safe = {};

export const Full = { args: { profile: 'full' } };

export const Lists = {
  args: {
    profile: 'full',
    text: [
      'What the fix touches:',
      '',
      '- The total, where the coupon is taken off',
      '- The basket page',
      '  - its summary',
      '  - its empty state',
      '',
      'In this order:',
      '',
      '1. Read the coupon',
      '2. Take it off the total',
      '   1. as a percentage of the basket',
      '   2. or as an amount',
      '3. Show the new total',
      '',
      '- [x] Read the total',
      '- [ ] Fix the percentage case',
    ].join('\n'),
  },
};

export const Alerts = {
  args: {
    profile: 'full',
    text: '> [!NOTE]\n> The tests ran on a copy of the data.\n\n> [!WARNING]\n> This changes every saved basket.\n\n> [!CAUTION]\n> Pushing now overwrites the remote branch.',
  },
};

export const OpenCodeFence = {
  args: { profile: 'full', streaming: true, text: 'The fix:\n\n```ts\nreturn sum(items) - discountOf(' },
};

export const BlockedImage = {
  args: {
    profile: 'full',
    text: 'Here is the chart:\n\n![The basket totals before and after](https://tracker.example.com/chart.png)\n\n<img src=x onerror="alert(1)">',
  },
};

export const Terms = {
  args: {
    text: 'The [coupon](# "A code a shopper types at checkout") takes 10% off the [basket](# "Everything in the cart, before shipping").',
  },
};

const LOG = [
  '## Every check the run made',
  '',
  ...Array.from(
    { length: 250 },
    (_, at) => `- Check ${at + 1}: the basket total with **coupon ${at + 1}** held`,
  ),
  '',
  '| Check | Basket | Total |',
  '| --- | --: | --: |',
  ...Array.from({ length: 240 }, (_, at) => `| ${at + 1} | 40.00 | ${(40 - (at % 10)).toFixed(2)} |`),
].join('\n');

export const Long = { args: { profile: 'full', text: LOG } };

const MARKED = [
  'Every word below is marked. Past the marks a block can take, the rest show as they are written:',
  '',
  '*mark* '.repeat(2200).trim(),
].join('\n');

export const PastTheLimit = { args: { profile: 'full', text: MARKED } };

const WIDE = [
  '|' + Array.from({ length: 200 }, (_, at) => ` C${at + 1} |`).join(''),
  '|' + ' --: |'.repeat(200),
  ...Array.from({ length: 100 }, (_, row) => '|' + ` ${row % 10} |`.repeat(201)),
].join('\n');

export const TableOverTheCellLimit = { args: { profile: 'full', text: WIDE } };

const NESTED = [
  'Quoted from the thread, quote by quote:',
  '',
  `${'> '.repeat(200)}The first words, under every quote.`,
  '',
  'The plan, step by step:',
  '',
  ...Array.from({ length: 80 }, (_, at) => `${'  '.repeat(at)}- Step ${at + 1}`),
].join('\n');

export const DeeplyNested = { args: { profile: 'full', text: NESTED } };

const drawLink = ({ href, children }: MarkdownLink) =>
  href.startsWith('work:') ? (
    <OrielButton slot="work-open" data-work={href.slice('work:'.length)}>
      {children}
    </OrielButton>
  ) : undefined;

export const LinkHook = {
  args: {
    profile: 'full',
    drawLink,
    text: 'The fix waits on [saved carts](work:saved-carts). The [coupon rules](https://example.com/coupons "Updated in March") say why.',
  },
};
