import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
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
    expect(read(root, 'src/app.css').split('\n').slice(0, 6)).toEqual([
      '@layer theme, base, oriel, components, utilities;',
      '@import "tailwindcss";',
      '@import "tw-animate-css";',
      "@import '@kurvball/oriel/styles.css';",
      "@import '@kurvball/oriel/theme.css';",
      "@import './oriel-theme.css';",
    ]);
    const theme = read(root, 'src/oriel-theme.css');
    expect(theme).toMatch(/^:root, \[data-theme='light'\] \{\n {2}--oriel-font-sans: /m);
    expect(theme).toMatch(/^\.dark, \[data-theme='dark'\] \{\n {2}--oriel-working: /m);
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

  it('puts its import after a use client directive, keeps CRLF, and remembers the entry on a second run', () => {
    const root = app({
      'package.json': manifest({ react: '^19.0.0' }),
      'src/main.tsx': "'use client';\r\n\r\nexport {};\r\n",
    });
    main(['init', '--dir', root]);
    expect(read(root, 'src/main.tsx')).toBe("'use client';\r\nimport './oriel.css';\r\n\r\nexport {};\r\n");
    const again = JSON.parse(main(['init', '--dir', root, '--json']).out) as {
      files: { path: string; change: string }[];
    };
    expect(again.files.find((file) => file.path === 'src/main.tsx')?.change).toBe('keep');
    const bare = app({ 'package.json': manifest({ react: '^19.0.0' }) });
    main(['init', '--dir', bare]);
    expect(main(['init', '--dir', bare]).out).toContain('Import oriel.css once, where your app starts.');
  });

  it('reads an import’s trailing comment or with clause as its end, and never inserts into later code', () => {
    const root = app({
      'package.json': manifest({ react: '^19.0.0', tailwindcss: '^4.1.0' }),
      'src/index.css': '@import "tailwindcss"; /* tw */\n:root {\n  --brand: red;\n}\n',
    });
    main(['init', '--dir', root]);
    expect(read(root, 'src/index.css').split('\n').slice(0, 7)).toEqual([
      '@layer theme, base, oriel, components, utilities;',
      '@import "tailwindcss"; /* tw */',
      "@import '@kurvball/oriel/styles.css';",
      "@import '@kurvball/oriel/theme.css';",
      "@import './oriel-theme.css';",
      ':root {',
      '  --brand: red;',
    ]);
    const entry = app({
      'package.json': manifest({ react: '^19.0.0' }),
      'src/main.tsx':
        "import App from './App'; // root\nimport data from './data.json' with { type: 'json' };\nconst options = {\n  mode: 'dark',\n};\n",
    });
    main(['init', '--dir', entry]);
    expect(read(entry, 'src/main.tsx')).toBe(
      "import App from './App'; // root\nimport data from './data.json' with { type: 'json' };\nimport './oriel.css';\nconst options = {\n  mode: 'dark',\n};\n",
    );
  });

  it('keeps the components folder inside the app when a tsconfig alias points out of it', () => {
    const root = app({
      'apps/web/package.json': manifest({ react: '^19.0.0' }),
      'apps/web/components.json': JSON.stringify({ aliases: { components: '@workspace/ui/components' } }),
      'apps/web/tsconfig.json': JSON.stringify({
        compilerOptions: { paths: { '@workspace/ui/*': ['../../packages/ui/src/*'] } },
      }),
      'apps/web/src/index.css': 'body {}\n',
    });
    const told = JSON.parse(main(['init', '--dir', join(root, 'apps/web'), '--json']).out) as {
      files: { path: string }[];
    };
    expect(told.files.map((file) => file.path)).toContain('src/components/oriel/FirstThread.tsx');
    expect(existsSync(join(root, 'packages'))).toBe(false);
  });

  it('finds the CSS that already imports Oriel, and the components folder from tsconfig paths', () => {
    const root = app({
      'package.json': manifest({ react: '^18.3.0 || ^19.0.0' }),
      'components.json': JSON.stringify({ aliases: { components: '~/components' } }),
      'tsconfig.json': '{\n  // paths\n  "compilerOptions": { "paths": { "~/*": ["./app/*"] }, },\n}\n',
      'app/styles/site.css': 'body {}\n',
    });
    main(['init', '--dir', root, '--css', join(root, 'app/styles/site.css')]);
    const again = JSON.parse(main(['init', '--dir', root, '--json']).out) as {
      files: { path: string; change: string }[];
    };
    expect(again.files.map((file) => [file.path, file.change])).toEqual([
      ['app/styles/oriel-theme.css', 'keep'],
      ['app/styles/site.css', 'keep'],
      ['app/components/oriel/FirstThread.tsx', 'keep'],
      ['app/components/oriel/first-thread.json', 'keep'],
    ]);
  });

  it('reads React from node_modules first, and lets ranges that allow 19 through', () => {
    const installed = app({
      'package.json': manifest({ react: '^19.0.0' }),
      'node_modules/react/package.json': JSON.stringify({ version: '18.3.1' }),
    });
    expect(main(['init', '--dir', installed])).toMatchObject({
      code: 1,
      err: expect.stringContaining('React 18.3.1'),
    });
    for (const range of ['>=18', 'catalog:', 'latest'])
      expect(
        main(['init', '--dir', app({ 'package.json': manifest({ react: range }) }), '--dry-run']).code,
      ).toBe(0);
    const peer = app({ 'package.json': JSON.stringify({ name: 'kit', peerDependencies: { react: '^19' } }) });
    expect(main(['init', '--dir', peer, '--dry-run']).code).toBe(0);
  });

  it('never writes outside the app, and stops cleanly when it can’t write', () => {
    const root = app({
      'package.json': manifest({ react: '^19.0.0' }),
      'src/index.css': 'body {}\n',
    });
    expect(main(['init', '--dir', root, '--css', '../elsewhere.css'])).toMatchObject({
      code: 1,
      err: expect.stringContaining('outside the app'),
    });
    expect(main(['init', '--dir', root, '--components', '/tmp/x'])).toMatchObject({
      code: 1,
      err: expect.stringContaining('outside the app'),
    });
    expect(main(['init', '--dir', root, '--css', 'src/indx.css'])).toMatchObject({
      code: 1,
      err: expect.stringContaining("doesn't exist"),
    });
    expect(main(['init', '--dir', root, '--css', 'src'])).toMatchObject({
      code: 1,
      err: expect.stringContaining('is a folder'),
    });
    const monorepo = app({
      'apps/web/package.json': manifest({ react: '^19.0.0' }),
      'apps/web/components.json': JSON.stringify({ tailwind: { css: '../../packages/ui/globals.css' } }),
      'packages/ui/globals.css': '@import "tailwindcss";\n',
    });
    expect(main(['init', '--dir', join(monorepo, 'apps/web')])).toMatchObject({
      code: 1,
      err: expect.stringContaining('outside the app'),
    });
    expect(read(monorepo, 'packages/ui/globals.css')).toBe('@import "tailwindcss";\n');
    writeFileSync(join(root, 'src/components'), 'a file where a folder goes');
    const stopped = main(['init', '--dir', root]);
    expect(stopped.code).toBe(1);
    expect(stopped.err).toMatch(
      /^oriel init stopped: .+ It had written src\/oriel-theme\.css and src\/index\.css before it stopped\.\n$/,
    );
  });

  it('changes nothing when a path it would write leads outside the app through a symbolic link', () => {
    const outside = app({ 'site.css': 'body {}\n' });
    const linkedFolder = app({
      'package.json': manifest({ react: '^19.0.0' }),
      'src/index.css': 'body {}\n',
    });
    symlinkSync(outside, join(linkedFolder, 'src/components'));
    const refused = main(['init', '--dir', linkedFolder]);
    expect(refused).toMatchObject({ code: 1 });
    expect(refused.err).toBe(
      "src/components/oriel/FirstThread.tsx and src/components/oriel/first-thread.json lead outside the app's root, or through a symbolic link to nothing, so oriel init changed nothing.\n",
    );
    expect(readdirSync(outside)).toEqual(['site.css']);
    expect(read(linkedFolder, 'src/index.css')).toBe('body {}\n');
    expect(existsSync(join(linkedFolder, 'src/oriel-theme.css'))).toBe(false);
    expect(main(['init', '--dir', linkedFolder, '--dry-run']).code).toBe(1);
    const linkedCss = app({ 'package.json': manifest({ react: '^19.0.0' }), 'src/main.tsx': 'export {};\n' });
    symlinkSync(join(outside, 'site.css'), join(linkedCss, 'src/index.css'));
    expect(main(['init', '--dir', linkedCss]).err).toContain('src/index.css leads outside');
    expect(read(outside, 'site.css')).toBe('body {}\n');
    const dangling = app({ 'package.json': manifest({ react: '^19.0.0' }), 'src/index.css': 'body {}\n' });
    symlinkSync(join(outside, 'theme.css'), join(dangling, 'src/oriel-theme.css'));
    expect(main(['init', '--dir', dangling, '--force']).err).toContain('src/oriel-theme.css leads outside');
    expect(existsSync(join(outside, 'theme.css'))).toBe(false);
    const through = app({ 'package.json': manifest({ react: '^19.0.0' }), 'src/index.css': 'body {}\n' });
    mkdirSync(join(outside, 'deep'));
    symlinkSync(join(outside, 'deep'), join(through, 'src/inner'));
    symlinkSync('inner/../y.css', join(through, 'src/oriel-theme.css'));
    expect(main(['init', '--dir', through]).err).toContain('src/oriel-theme.css leads outside');
    expect(existsSync(join(outside, 'y.css'))).toBe(false);
    const parent = app({ 'package.json': manifest({ react: '^19.0.0' }) });
    mkdirSync(join(outside, 'deep/src'));
    writeFileSync(
      join(outside, 'deep/src/index.css'),
      "@import '@kurvball/oriel/styles.css';\n@import './oriel-theme.css';\n",
    );
    symlinkSync(join(outside, 'deep/src'), join(parent, 'src'));
    symlinkSync('../x.css', join(outside, 'deep/src/oriel-theme.css'));
    const linkedParent = main(['init', '--dir', parent, '--force', '--components', 'lib']);
    expect(linkedParent.code).toBe(1);
    expect(linkedParent.err).toMatch(/^src\/oriel-theme\.css leads outside/);
    expect(existsSync(join(outside, 'deep/x.css'))).toBe(false);
    expect(existsSync(join(outside, 'deep/src/components'))).toBe(false);
    const looped = app({ 'package.json': manifest({ react: '^19.0.0' }), 'src/index.css': 'body {}\n' });
    symlinkSync(join(looped, 'src/b.css'), join(looped, 'src/oriel-theme.css'));
    symlinkSync(join(looped, 'src/oriel-theme.css'), join(looped, 'src/b.css'));
    expect(main(['init', '--dir', looped, '--force']).code).toBe(1);
  });

  it('follows a symbolic link that stays inside the app, and an app root that is itself a link', () => {
    const real = app({ 'package.json': manifest({ react: '^19.0.0' }), 'src/index.css': 'body {}\n' });
    mkdirSync(join(real, 'src/shared'));
    symlinkSync(join(real, 'src/shared'), join(real, 'src/components'));
    const linkedRoot = `${real}-link`;
    made.push(linkedRoot);
    symlinkSync(real, linkedRoot);
    expect(main(['init', '--dir', linkedRoot]).code).toBe(0);
    expect(existsSync(join(real, 'src/shared/oriel/FirstThread.tsx'))).toBe(true);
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
