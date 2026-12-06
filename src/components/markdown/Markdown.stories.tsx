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
