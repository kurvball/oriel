import { FileList } from './FileList.tsx';

export default {
  title: 'Oriel/FileList',
  component: FileList,
  args: {
    files: [
      { path: 'apps/web/basket/total.ts', change: 'changed' },
      { path: 'apps/web/basket/total.test.ts', change: 'added' },
      { path: 'apps/web/basket/legacy.ts', change: 'removed' },
      { path: 'apps/web/checkout/card/retry.ts', change: 'read' },
    ],
  },
};

export const Changed = {};

export const Empty = { args: { files: [] } };

export const Long = {
  args: {
    files: Array.from({ length: 14 }, (_, at) => ({
      path: `apps/web/checkout/steps/step-${String(at + 1).padStart(2, '0')}.ts`,
      change: at % 3 === 0 ? 'added' : 'changed',
    })),
  },
};
