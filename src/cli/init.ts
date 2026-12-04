import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { majorOf, readApp, type App } from './app.ts';
import type { Said } from './oriel.ts';
import { firstThread, RECORDING, themeFile, tokensText } from './starter.ts';

export interface Change {
  path: string;
  change: 'edit' | 'write' | 'keep';
  what: string;
}

interface Planned extends Change {
  text?: string;
}

interface Options {
  root: string;
  css?: string;
  components?: string;
  dryRun: boolean;
  force: boolean;
  json: boolean;
}

const FLAGS = new Set(['--dry-run', '--force', '--json']);
const VALUED = new Set(['--dir', '--css', '--components']);

const STYLES = '@kurvball/oriel/styles.css';
const TAILWIND_THEME = '@kurvball/oriel/theme.css';
const THEME = 'oriel-theme.css';

const slash = (path: string): string => path.split(sep).join('/');

const importPath = (from: string, to: string): string => {
  const path = slash(relative(dirname(from), to));
  return path.startsWith('.') ? path : `./${path}`;
};

const joined = (items: string[]): string =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const imports = (text: string, specifier: string): boolean =>
  new RegExp(`@import\\s+(url\\()?['"]${escaped(specifier)}['"]`).test(text);

function afterLast(text: string, pattern: RegExp, added: string[]): string {
  const lines = text.split('\n');
  const last = lines.reduce((at, line, index) => (pattern.test(line) ? index : at), -1);
  lines.splice(last + 1, 0, ...added);
  return lines.join('\n');
}

function parsed(rest: string[]): Options | Said {
  const values: Record<string, string> = {};
  for (let at = 0; at < rest.length; at += 1) {
    const arg = rest[at]!;
    if (VALUED.has(arg)) {
      const value = rest[at + 1];
      if (value === undefined || value.startsWith('--'))
        return { code: 2, out: '', err: `${arg} needs a path after it.\n` };
      values[arg] = value;
      at += 1;
    } else if (arg.startsWith('--') && !FLAGS.has(arg))
      return { code: 2, out: '', err: `oriel init has no option ${arg}.\n` };
    else if (!arg.startsWith('--'))
      return { code: 2, out: '', err: `oriel init takes only options, not “${arg}”.\n` };
  }
  return {
    root: resolve(values['--dir'] ?? '.'),
    css: values['--css'],
    components: values['--components'],
    dryRun: rest.includes('--dry-run'),
    force: rest.includes('--force'),
    json: rest.includes('--json'),
  };
}

function written(app: App, path: string, text: string, what: string, force: boolean): Planned {
  return existsSync(join(app.root, path)) && !force
    ? { path, change: 'keep', what: 'already there; --force writes it again' }
    : { path, change: 'write', what, text };
}

function planned(app: App, options: Options): { files: Planned[]; next: string[] } {
  const files: Planned[] = [];
  const next: string[] = [];
  const css = options.css ?? app.css ?? join(existsSync(join(app.root, 'src')) ? 'src' : '', 'oriel.css');
  const cssText = existsSync(join(app.root, css)) ? readFileSync(join(app.root, css), 'utf8') : null;
  const theme = join(dirname(css), THEME);
  const classDark = app.shadcn || /\.dark\b/.test(cssText ?? '');
  files.push(
    written(
      app,
      theme,
      themeFile(tokensText(), classDark),
      "Oriel's colours and fonts, light and dark, for you to change",
      options.force,
    ),
  );
  const wanted: [string, string][] = [
    [STYLES, "Oriel's stylesheet"],
    ...(app.tailwind ? ([[TAILWIND_THEME, 'its Tailwind theme']] as [string, string][]) : []),
    [importPath(css, theme), 'your theme'],
  ];
  const missing = wanted.filter(([specifier]) => !imports(cssText ?? '', specifier));
  const lines = missing.map(([specifier]) => `@import '${specifier}';`);
  if (cssText === null) {
    files.push({
      path: css,
      change: 'write',
      what: `imports ${joined(wanted.map(([, said]) => said))}`,
      text: `${lines.join('\n')}\n`,
    });
    const entryText = app.entry ? readFileSync(join(app.root, app.entry), 'utf8') : null;
    const specifier = app.entry ? importPath(app.entry, css) : '';
    if (app.entry && entryText !== null && !entryText.includes(`'${specifier}'`))
      files.push({
        path: app.entry,
        change: 'edit',
        what: `imports ${slash(css)}`,
        text: afterLast(entryText, /^(import\b|\}\s*from\b|['"]use client['"]).*['"];?\s*$/, [
          `import '${specifier}';`,
        ]),
      });
    else if (!app.entry) next.push(`Import ${slash(css)} once, where your app starts.`);
  } else if (missing.length === 0) files.push({ path: css, change: 'keep', what: 'already imports Oriel' });
  else
    files.push({
      path: css,
      change: 'edit',
      what: `imports ${joined(missing.map(([, said]) => said))}`,
      text: afterLast(cssText, /^@(import|charset)\b/, lines),
    });
  const folder = options.components ?? app.components;
  const component = join(folder, 'FirstThread.tsx');
  files.push(
    written(app, component, firstThread(app.next), 'a thread replayed from a recording', options.force),
  );
  files.push(
    written(
      app,
      join(folder, 'first-thread.json'),
      `${JSON.stringify(RECORDING, null, 2)}\n`,
      'the recording it replays',
      options.force,
    ),
  );
  const page = ['src/App.tsx', 'src/App.jsx', 'app/page.tsx', 'src/app/page.tsx'].find((file) =>
    existsSync(join(app.root, file)),
  );
  next.push(`Render <FirstThread /> from ${slash(component)}${page ? `, such as in ${page}` : ''}.`);
  next.push(
    'oriel list names every component, and oriel show <Component> gives its props, words and states.',
  );
  return { files: files.map((file) => ({ ...file, path: slash(file.path) })), next };
}

const VERBS = {
  write: ['wrote', 'would write'],
  edit: ['edited', 'would edit'],
  keep: ['kept', 'keeps'],
} as const;

function told(app: App, files: Change[], next: string[], dryRun: boolean): string {
  const stack = [
    `React ${app.react}`,
    ...(app.tailwind ? ['Tailwind 4'] : []),
    ...(app.shadcn ? ['shadcn'] : []),
    ...(app.next ? ['Next.js'] : []),
  ];
  const width = Math.max(...files.map((file) => file.path.length));
  return [
    `${dryRun ? 'Would set' : 'Set'} Oriel up in ${app.name} (${stack.join(', ')}):`,
    '',
    ...files.map(
      (file) => `  ${VERBS[file.change][dryRun ? 1 : 0].padEnd(11)} ${file.path.padEnd(width)}  ${file.what}`,
    ),
    '',
    'Next:',
    ...next.map((step) => `  ${step}`),
    '',
  ].join('\n');
}

export function initCommand(rest: string[]): Said {
  const options = parsed(rest);
  if ('code' in options) return options;
  const app = readApp(options.root);
  if (typeof app === 'string') return { code: 1, out: '', err: `${app}\n` };
  if (app.react === null)
    return { code: 1, out: '', err: 'Oriel draws with React 19, and this app has no react dependency.\n' };
  const major = majorOf(app.react);
  if (major !== null && major < 19)
    return {
      code: 1,
      out: '',
      err: `Oriel needs React 19, and this app's react is ${app.react}: upgrade React first.\n`,
    };
  const { files, next } = planned(app, options);
  if (!options.dryRun)
    for (const file of files) {
      if (file.text === undefined) continue;
      mkdirSync(dirname(join(app.root, file.path)), { recursive: true });
      writeFileSync(join(app.root, file.path), file.text);
    }
  const changes = files.map(({ path, change, what }) => ({ path, change, what }));
  if (options.json) {
    const said = { react: app.react, tailwind: app.tailwind, shadcn: app.shadcn, next: app.next };
    return {
      code: 0,
      out: `${JSON.stringify({ v: 1, root: app.root, dryRun: options.dryRun, app: { name: app.name, ...said }, files: changes, next })}\n`,
      err: '',
    };
  }
  return { code: 0, out: told(app, changes, next, options.dryRun), err: '' };
}
