import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { main } from './oriel.ts';
import { RECORDING } from './starter.ts';

const made: string[] = [];

afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

function app(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'oriel-init-'));
  made.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const manifest = (dependencies: Record<string, string>, name = 'shop') =>
  `${JSON.stringify({ name, dependencies })}\n`;

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

const schema = JSON.parse(
  readFileSync(new URL('../../schema/v1/init.schema.json', import.meta.url), 'utf8'),
) as object;

describe('oriel init', () => {
  it('imports Oriel into a shadcn app’s Tailwind CSS, after its last import, and follows its .dark class', () => {
    const root = app({
      'package.json': manifest({ react: '^19.1.0', tailwindcss: '^4.1.0' }),
      'components.json': JSON.stringify({
        tailwind: { css: 'src/app.css' },
        aliases: { components: '@/components' },
      }),
      'src/app.css':
        '@import "tailwindcss";\n@import "tw-animate-css";\n\n:root {\n  --background: white;\n}\n',
      'src/App.tsx': 'export default function App() { return null; }\n',
    });
    const said = main(['init', '--dir', root, '--json']);
    expect(said.code).toBe(0);
    const told = JSON.parse(said.out) as { files: { path: string; change: string }[]; next: string[] };
    expect(new Ajv2020({ strict: false }).validate(schema, told)).toBe(true);
    expect(told.files.map((file) => [file.path, file.change])).toEqual([
      ['src/oriel-theme.css', 'write'],
      ['src/app.css', 'edit'],
      ['src/components/oriel/FirstThread.tsx', 'write'],
      ['src/components/oriel/first-thread.json', 'write'],
    ]);
    expect(read(root, 'src/app.css').split('\n').slice(0, 5)).toEqual([
      '@import "tailwindcss";',
      '@import "tw-animate-css";',
      "@import '@kurvball/oriel/styles.css';",
      "@import '@kurvball/oriel/theme.css';",
      "@import './oriel-theme.css';",
    ]);
    const theme = read(root, 'src/oriel-theme.css');
    expect(theme).toMatch(/^\.dark \{\n {2}--oriel-working: /m);
    expect(theme).not.toContain('prefers-color-scheme');
    expect(theme).not.toContain('--oriel-space-');
    expect(told.next[0]).toBe(
      'Render <FirstThread /> from src/components/oriel/FirstThread.tsx, such as in src/App.tsx.',
    );
    const again = JSON.parse(main(['init', '--dir', root, '--json']).out) as { files: { change: string }[] };
    expect(again.files.map((file) => file.change)).toEqual(['keep', 'keep', 'keep', 'keep']);
  });

  it('writes oriel.css and imports it from the entry, after a multi-line import, when the app has no CSS', async () => {
    const root = app({
      'package.json': manifest({ react: '19.0.0' }),
      'src/main.tsx': "import {\n  createRoot,\n} from 'react-dom/client';\n\ncreateRoot(document.body);\n",
    });
    expect(main(['init', '--dir', root]).out).toMatch(/^Set Oriel up in shop \(React 19\.0\.0\):/);
    expect(read(root, 'src/main.tsx')).toBe(
      "import {\n  createRoot,\n} from 'react-dom/client';\nimport './oriel.css';\n\ncreateRoot(document.body);\n",
    );
    expect(read(root, 'src/oriel.css')).toBe(
      "@import '@kurvball/oriel/styles.css';\n@import './oriel-theme.css';\n",
    );
    expect(read(root, 'src/oriel-theme.css')).toContain(
      "@media (prefers-color-scheme: dark) {\n  :root:not([data-theme='light']) {",
    );
    const loaded = (await import(join(root, 'src/components/oriel/FirstThread.tsx'))) as {
      FirstThread: ComponentType;
    };
    expect(renderToString(createElement(loaded.FirstThread))).toContain('Why is the basket total wrong?');
  });

  it('marks the first component a client component in a Next.js app', () => {
    const root = app({
      'package.json': manifest({ react: '^19', next: '^16' }),
      'app/globals.css': 'body { margin: 0; }\n',
      'app/layout.tsx': "import './globals.css';\n",
    });
    main(['init', '--dir', root]);
    expect(read(root, 'components/oriel/FirstThread.tsx').startsWith("'use client';\n\n")).toBe(true);
    expect(
      read(root, 'app/globals.css').startsWith(
        "@import '@kurvball/oriel/styles.css';\n@import './oriel-theme.css';\nbody",
      ),
    ).toBe(true);
  });

  it('changes nothing on a dry run, and writes again only with --force', () => {
    const root = app({ 'package.json': manifest({ react: '^19.0.0' }), 'src/index.css': 'body {}\n' });
    const dry = main(['init', '--dir', root, '--dry-run']);
    expect(dry.out).toContain('would write src/oriel-theme.css');
    expect(existsSync(join(root, 'src/oriel-theme.css'))).toBe(false);
    expect(read(root, 'src/index.css')).toBe('body {}\n');
    main(['init', '--dir', root]);
    writeFileSync(join(root, 'src/oriel-theme.css'), ':root {}\n');
    main(['init', '--dir', root]);
    expect(read(root, 'src/oriel-theme.css')).toBe(':root {}\n');
    main(['init', '--dir', root, '--force']);
    expect(read(root, 'src/oriel-theme.css')).toContain('--oriel-working');
  });

  it('refuses an app it can’t set up, and options it doesn’t know', () => {
    const empty = app({});
    expect(main(['init', '--dir', empty])).toMatchObject({
      code: 1,
      err: expect.stringContaining('No package.json'),
    });
    const none = app({ 'package.json': manifest({}) });
    expect(main(['init', '--dir', none])).toMatchObject({
      code: 1,
      err: expect.stringContaining('no react dependency'),
    });
    const old = app({ 'package.json': manifest({ react: '^18.2.0' }) });
    expect(main(['init', '--dir', old])).toMatchObject({ code: 1, err: expect.stringContaining('^18.2.0') });
    expect(main(['init', '--everything']).code).toBe(2);
    expect(main(['init', 'here']).code).toBe(2);
    expect(main(['init', '--dir']).code).toBe(2);
  });

  it('writes the recording the tutorial draws', () => {
    expect(RECORDING).toEqual(
      JSON.parse(
        readFileSync(new URL('../../docs/samples/tutorial/recording.json', import.meta.url), 'utf8'),
      ),
    );
  });
});
