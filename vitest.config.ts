import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@kurvball/oriel/core', replacement: here('./src/core/index.ts') },
      { find: '@kurvball/oriel/selection-ask', replacement: here('./src/components/selection-ask/index.ts') },
      { find: '@kurvball/oriel/highlight', replacement: here('./src/primitives/highlight.ts') },
      { find: '@kurvball/oriel/hooks', replacement: here('./src/primitives/index.ts') },
      { find: /^@kurvball\/oriel$/, replacement: here('./src/index.ts') },
    ],
  },
  test: {
    testTimeout: 30_000,
    hookTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: [
            'src/**/*.test.ts',
            'scripts/**/*.test.ts',
            'test/**/*.test.ts',
            'docs/scripts/**/*.test.ts',
          ],
          exclude: ['src/primitives/**', 'src/components/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          globals: true,
          include: [
            'src/primitives/**/*.test.{ts,tsx}',
            'src/components/**/*.test.{ts,tsx}',
            'playground/**/*.test.{ts,tsx}',
          ],
        },
      },
    ],
  },
});
