import { defineConfig } from '@kurvball/ashlar';

export default defineConfig({
  include: ['src', 'playground', 'scripts', 'test', 'docs/scripts', 'docs/samples'],
  apps: [
    {
      root: '.',
      stack: 'web',
      main: ['src/cli'],
      renderer: ['src/components', 'src/primitives', 'playground'],
      shared: ['src/core'],
      features: ['src/components/*'],
      primitives: ['src/primitives'],
      client: [],
      areas: ['src/cli'],
    },
  ],
});
