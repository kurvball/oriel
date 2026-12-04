import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: here('.'),
  base: './',
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@kurvball/oriel/core', replacement: here('../src/core/index.ts') },
      {
        find: '@kurvball/oriel/selection-ask',
        replacement: here('../src/components/selection-ask/index.ts'),
      },
      { find: '@kurvball/oriel/highlight', replacement: here('../src/primitives/highlight.ts') },
      { find: '@kurvball/oriel/hooks', replacement: here('../src/primitives/index.ts') },
      { find: /^@kurvball\/oriel$/, replacement: here('../src/index.ts') },
    ],
  },
  server: { fs: { allow: [here('..')] } },
  build: { outDir: here('dist'), emptyOutDir: true, assetsInlineLimit: 0, reportCompressedSize: false },
});
