import type { ChangedFile } from './ChangedFiles.tsx';
import { ChangedFiles } from './ChangedFiles.tsx';

const total: ChangedFile = {
  path: 'apps/web/basket/total.ts',
  change: 'changed',
  where: 'shop',
  why: ['Takes the coupon off before tax'],
  base: [
    'function total(basket) {',
    '  const sum = basket.items.reduce((all, item) => all + item.price, 0);',
    '  return sum + tax(sum);',
    '}',
  ].join('\n'),
  head: [
    'function total(basket) {',
    '  const sum = basket.items.reduce((all, item) => all + item.price, 0);',
    '  const off = coupon(basket, sum);',
    '  return sum - off + tax(sum - off);',
    '}',
  ].join('\n'),
};

const test: ChangedFile = {
  path: 'apps/web/basket/total.test.ts',
  change: 'added',
  where: 'shop',
  why: ['Tests the coupon', 'Tests an empty basket'],
  base: null,
  head: "it('takes the coupon off', () => {\n  expect(total(withCoupon)).toBe(90);\n});",
};

const moved: ChangedFile = {
  path: 'apps/web/basket/coupon.ts',
  change: 'renamed',
  from: 'apps/web/checkout/coupon.ts',
  where: 'shop',
  base: 'const coupon = (basket) => basket.coupon?.amount ?? 0;',
  head: 'const coupon = (basket, sum) => basket.coupon?.percent ? sum * basket.coupon.percent : 0;',
};

const gone: ChangedFile = {
  path: 'apps/web/basket/legacy.ts',
  change: 'removed',
  where: 'shop',
  base: 'const legacyTotal = () => 0;',
  head: null,
};

const logo: ChangedFile = {
  path: 'apps/web/public/coupon-badge.png',
  change: 'added',
  where: 'shop',
  binary: true,
};

const lockfile: ChangedFile = {
  path: 'pnpm-lock.yaml',
  change: 'changed',
  where: 'shop',
  why: ['A new dependency for the coupon rules'],
  large: true,
};

export default {
  title: 'Oriel/ChangedFiles',
  component: ChangedFiles,
  args: {
    files: [total, test, moved, gone, logo, lockfile],
    onOpenChange: () => undefined,
  },
};

export const Closed = {};

export const OpenOnItsLines = { args: { open: [total.path] } };

export const SeveralOpen = { args: { open: [total.path, test.path, moved.path] } };

export const SideBySide = { args: { open: [total.path], layout: 'split' } };

export const Renamed = { args: { open: [moved.path] } };

export const Removed = { args: { open: [gone.path] } };

export const NotText = { args: { open: [logo.path] } };

export const TooLarge = { args: { open: [lockfile.path] } };

export const NoFiles = { args: { files: [] } };
