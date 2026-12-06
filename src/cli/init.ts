import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { allows, escapes, inside, majorOf, readApp, TAILWIND, type App } from './app.ts';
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
const LAYERS = '@layer theme, base, oriel, components, utilities;';

const slash = (path: string): string => path.split(sep).join('/');

const importPath = (from: string, to: string): string => {
  const path = slash(relative(dirname(from), to));
  return /^\.\.?\//.test(path) ? path : `./${path}`;
};

const joined = (items: string[]): string =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const imports = (text: string, specifier: string): boolean =>
  new RegExp(`@import\\s+(url\\()?['"]${escaped(specifier)}['"]`).test(text);

const quoted = (text: string, specifier: string): boolean =>
  text.includes(`'${specifier}'`) || text.includes(`"${specifier}"`);

interface Statement {
  starts: RegExp;
  ends: RegExp;
  stops: RegExp;
}

function inserted(text: string, statement: Statement, added: string[], top = false): string {
  const { starts, ends, stops } = statement;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  let last = -1;
  for (let at = 0; at < lines.length; at += 1) {
    if (top && !/^\s*@charset\b/.test(lines[at]!)) break;
    if (!starts.test(lines[at]!)) continue;
    let end = at;
    while (end < lines.length - 1 && !ends.test(lines[end]!)) {
      if (stops.test(lines[end + 1]!)) {
        end = at;
        break;
      }
      end += 1;
    }
    last = end;
    at = end;
  }
  lines.splice(last + 1, 0, ...added);
  return lines.join(eol);
}

const COMMENT = String.raw`\s*(\/\*.*\*\/|\/\/.*)?\s*$`;

const CSS_IMPORT: Statement = {
  starts: /^\s*@(import|charset)\b/,
  ends: new RegExp(`;${COMMENT}`),
  stops: /[{}]|^\s*@(?!import\b)/,
};

const JS_IMPORT: Statement = {
  starts: /^(['"]use client['"]|import[\s{*'"])/,
  ends: new RegExp(String.raw`(['"]|\})\s*(with\s*\{[^}]*\})?;?` + COMMENT),
  stops: /^(?![\s}])|[=(]/,
};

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

function refusal(app: App, options: Options): string | null {
  if (app.installed !== null && (majorOf(app.installed) ?? 0) < 19)
    return `Oriel needs React 19, and this app has React ${app.installed}: upgrade React first.`;
  if (app.installed === null && app.react === null)
    return 'Oriel draws with React 19, and this app has no react dependency.';
  if (app.installed === null && app.react !== null && !allows(app.react, 19))
    return `Oriel needs React 19, and this app's react is ${app.react}: upgrade React first.`;
  if (options.css !== undefined) {
    const css = inside(app.root, options.css);
    if (css === null) return `${options.css} is outside the app's root, ${app.root}.`;
    if (!existsSync(join(app.root, css)))
      return `${options.css} doesn't exist: pass the app's CSS file, or leave --css out.`;
    if (statSync(join(app.root, css)).isDirectory())
      return `${options.css} is a folder: pass the app's CSS file.`;
  } else if (app.css !== null && inside(app.root, app.css) === null)
    return `The CSS file components.json names, ${app.css}, is outside the app's root: run oriel init in the package that holds it, or pass --css.`;
  if (options.components !== undefined && inside(app.root, options.components) === null)
    return `${options.components} is outside the app's root, ${app.root}.`;
  return null;
}

function planned(app: App, options: Options): { files: Planned[]; next: string[] } {
  const files: Planned[] = [];
  const next: string[] = [];
  const found = options.css ?? app.css;
  const css = found
    ? inside(app.root, found)!
    : join(existsSync(join(app.root, 'src')) ? 'src' : '', 'oriel.css');
  const own = /(^|[\\/])oriel\.css$/.test(css) && options.css === undefined;
  const cssText = existsSync(join(app.root, css)) ? readFileSync(join(app.root, css), 'utf8') : null;
  const theme = join(dirname(css), THEME);
  const classDark = app.shadcn || /\.dark(?![\w-])[^{]*\{[^}]*--background\s*:/.test(cssText ?? '');
  files.push(
    written(
      app,
      theme,
      themeFile(tokensText(), classDark),
      "Oriel's colours, shadows and fonts, light and dark, for you to change",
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
  const layered = cssText !== null && TAILWIND.test(cssText) && !/@layer[^;{]*\boriel\b[^;{]*;/.test(cssText);
  if (cssText === null)
    files.push({
      path: css,
      change: 'write',
      what: `imports ${joined(wanted.map(([, said]) => said))}`,
      text: `${lines.join('\n')}\n`,
    });
  else if (missing.length === 0 && !layered)
    files.push({ path: css, change: 'keep', what: 'already imports Oriel' });
  else {
    const said = [
      ...(layered ? ["puts Oriel's layer under Tailwind's utilities"] : []),
      ...(missing.length > 0 ? [`imports ${joined(missing.map(([, each]) => each))}`] : []),
    ];
    const top = layered ? inserted(cssText, CSS_IMPORT, [LAYERS], true) : cssText;
    files.push({
      path: css,
      change: 'edit',
      what: joined(said),
      text: missing.length > 0 ? inserted(top, CSS_IMPORT, lines) : top,
    });
  }
  if (own && app.entry) {
    const entryText = readFileSync(join(app.root, app.entry), 'utf8');
    const specifier = importPath(app.entry, css);
    files.push(
      quoted(entryText, specifier)
        ? { path: app.entry, change: 'keep', what: `already imports ${slash(css)}` }
        : {
            path: app.entry,
            change: 'edit',
            what: `imports ${slash(css)}`,
            text: inserted(entryText, JS_IMPORT, [`import '${specifier}';`]),
          },
    );
  } else if (own) next.push(`Import ${slash(css)} once, where your app starts.`);
  const folder = options.components !== undefined ? inside(app.root, options.components)! : app.components;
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
  if (app.tailwind && !app.shadcn)
    next.push(
      "Oriel's Tailwind theme sets font-sans, font-serif and font-mono to Oriel's fonts: set your own in an @theme after it to keep yours.",
    );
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
    `React ${app.installed ?? app.react}`,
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
  const refused = refusal(app, options);
  if (refused) return { code: 1, out: '', err: `${refused}\n` };
  const done: string[] = [];
  try {
    const { files, next } = planned(app, options);
    const escaping = files.filter((file) => file.text !== undefined && escapes(app.root, file.path));
    if (escaping.length > 0)
      return {
        code: 1,
        out: '',
        err: `${joined(escaping.map((file) => file.path))} ${escaping.length === 1 ? 'leads' : 'lead'} outside the app's root, or through a symbolic link to nothing, so oriel init changed nothing.\n`,
      };
    if (!options.dryRun)
      for (const file of files) {
        if (file.text === undefined) continue;
        mkdirSync(dirname(join(app.root, file.path)), { recursive: true });
        writeFileSync(join(app.root, file.path), file.text);
        done.push(file.path);
      }
    const changes = files.map(({ path, change, what }) => ({ path, change, what }));
    if (!options.json) return { code: 0, out: told(app, changes, next, options.dryRun), err: '' };
    const found = {
      react: app.installed ?? app.react ?? '',
      tailwind: app.tailwind,
      shadcn: app.shadcn,
      next: app.next,
    };
    return {
      code: 0,
      out: `${JSON.stringify({ v: 1, root: app.root, dryRun: options.dryRun, app: { name: app.name, ...found }, files: changes, next })}\n`,
      err: '',
    };
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    const partly =
      done.length > 0 ? ` It had written ${joined(done)} before it stopped.` : ' It changed nothing.';
    return { code: 1, out: '', err: `oriel init stopped: ${why}.${partly}\n` };
  }
}
