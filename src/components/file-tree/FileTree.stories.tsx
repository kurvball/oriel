import { FileTree } from './FileTree.tsx';

const FILES = [
  { path: 'apps/web/basket/lines.ts' },
  { path: 'apps/web/basket/store.ts' },
  { path: 'apps/web/basket/total.test.ts' },
  { path: 'apps/web/basket/total.ts', changed: true },
  { path: 'apps/web/checkout/card/retry.ts' },
  { path: 'apps/web/checkout/submit.ts', changed: true },
  { path: 'apps/web/checkout/steps/step-2.tsx' },
  { path: 'apps/web/checkout/steps/step-10.tsx' },
  { path: 'apps/api/orders/create.ts' },
  { path: 'packages/ui/src/money.ts' },
  { path: '.env.production', withheld: true },
  { path: 'README.md' },
  { path: 'package.json' },
];

export default {
  title: 'Oriel/FileTree',
  component: FileTree,
  args: { files: FILES, onFile: () => undefined },
};

export const Closed = {};

export const OpenAtAFile = { args: { current: 'apps/web/basket/total.ts' } };

export const Marks = { args: { current: 'apps/web/checkout/submit.ts' } };

export const Empty = { args: { files: [] } };

export const MessyPaths = {
  args: {
    files: [
      { path: './apps/web/basket/total.ts', changed: true },
      { path: '/apps/web/basket/lines.ts' },
      { path: 'apps\\web\\basket\\store.ts' },
      { path: 'apps/web/basket/fixtures/' },
      { path: 'apps/web/basket' },
      { path: 'apps/web/basket/total.ts' },
    ],
    current: '/apps/web/basket/total.ts',
  },
};
