import { FilePath } from './FilePath.tsx';

export default {
  title: 'Oriel/FilePath',
  component: FilePath,
  args: { path: 'apps/web/basket/total.ts', root: 'shop', onFolder: () => undefined },
};

export const Folders = {};

export const AsText = { args: { onFolder: undefined } };

export const AtTheRoot = { args: { path: 'README.md' } };
