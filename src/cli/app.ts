import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path';

export interface App {
  root: string;
  name: string;
  react: string | null;
  installed: string | null;
  tailwind: boolean;
  shadcn: boolean;
  next: boolean;
  css: string | null;
  named: boolean;
  entry: string | null;
  components: string;
}

interface Manifest {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

interface Shadcn {
  tailwind?: { css?: string };
  aliases?: { components?: string };
}

const CSS = [
  'src/index.css',
  'src/styles.css',
  'src/style.css',
  'src/globals.css',
  'src/styles/globals.css',
  'src/app.css',
  'src/app/globals.css',
  'app/globals.css',
  'app/app.css',
  'styles/globals.css',
  'src/App.css',
  'src/oriel.css',
  'oriel.css',
];

const ENTRIES = [
  'src/main.tsx',
  'src/main.jsx',
  'src/main.ts',
  'src/main.js',
  'src/index.tsx',
  'src/index.jsx',
  'src/index.ts',
  'src/index.js',
  'src/app/layout.tsx',
  'src/app/layout.jsx',
  'src/app/layout.js',
  'app/layout.tsx',
  'app/layout.jsx',
  'app/layout.js',
  'app/root.tsx',
  'app/root.jsx',
  'src/pages/_app.tsx',
  'src/pages/_app.jsx',
  'pages/_app.tsx',
  'pages/_app.jsx',
];

export const TAILWIND = /@import\s+['"]tailwindcss['"]/;

export const ORIEL = /@import\s+(url\()?['"]@kurvball\/oriel\/styles\.css['"]/;

const read = (file: string): string | null => (existsSync(file) ? readFileSync(file, 'utf8') : null);

export const majorOf = (version: string): number | null => {
  const found = /(\d+)/.exec(version);
  return found ? Number(found[1]) : null;
};

export function allows(range: string, major: number): boolean {
  return range.split('||').some((each) => {
    const first = majorOf(each);
    if (first === null || /^\s*>/.test(each)) return true;
    if (/^\s*<=/.test(each)) return first >= major;
    if (/^\s*</.test(each)) return first > major;
    return first >= major;
  });
}

export function inside(root: string, path: string): string | null {
  const within = relative(root, resolve(root, path));
  return within === '..' || within.startsWith(`..${sep}`) || isAbsolute(within) ? null : within;
}

const linkOf = (path: string): string | null => {
  try {
    return lstatSync(path).isSymbolicLink() ? resolve(dirname(path), readlinkSync(path)) : null;
  } catch {
    return null;
  }
};

export function realOf(path: string): string | null {
  const rest: string[] = [];
  let at = resolve(path);
  for (let hops = 0; hops < 64; hops += 1) {
    try {
      return join(realpathSync(at), ...rest);
    } catch {
      const link = linkOf(at);
      if (link !== null) {
        at = link;
        continue;
      }
      const parent = dirname(at);
      if (parent === at) return join(at, ...rest);
      rest.unshift(basename(at));
      at = parent;
    }
  }
  return null;
}

export function escapes(root: string, path: string): boolean {
  const real = realOf(join(root, path));
  const realRoot = realOf(root);
  return real === null || realRoot === null || inside(realRoot, real) === null;
}

const loose = (text: string): string =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[\s,{[])\/\/.*$/gm, '$1')
    .replace(/,(\s*[}\]])/g, '$1');

function readJson<T>(file: string, lenient = false): T | null | 'invalid' {
  const text = read(file);
  if (text === null) return null;
  try {
    return JSON.parse(lenient ? loose(text) : text) as T;
  } catch {
    return 'invalid';
  }
}

function installedVersion(root: string, name: string): string | null {
  for (let folder = root; ; folder = dirname(folder)) {
    const found = readJson<{ version?: string }>(join(folder, 'node_modules', name, 'package.json'));
    if (found && found !== 'invalid' && found.version) return found.version;
    if (dirname(folder) === folder) return null;
  }
}

function aliased(root: string, alias: string): string | null {
  for (const name of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json']) {
    const config = readJson<{ compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> } }>(
      join(root, name),
      true,
    );
    if (!config || config === 'invalid') continue;
    for (const [key, targets] of Object.entries(config.compilerOptions?.paths ?? {})) {
      const target = targets[0];
      if (!key.endsWith('/*') || !target?.endsWith('/*') || !alias.startsWith(key.slice(0, -1))) continue;
      const mapped = normalize(
        join(config.compilerOptions?.baseUrl ?? '.', target.slice(0, -1), alias.slice(key.length - 1)),
      );
      return inside(root, mapped);
    }
  }
  return null;
}

function cssUnder(root: string, folder: string, depth: number): string[] {
  if (depth < 0 || !existsSync(join(root, folder))) return [];
  return readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : cssUnder(root, path, depth - 1);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

function componentsOf(root: string, alias: string | undefined): string {
  const inSrc = existsSync(join(root, 'src'));
  const mapped = alias ? aliased(root, alias) : null;
  if (mapped) return join(mapped, 'oriel');
  if (alias && /^[@~]\//.test(alias)) return join(inSrc ? 'src' : '', alias.slice(2), 'oriel');
  return join(inSrc ? 'src' : '', 'components', 'oriel');
}

export function readApp(root: string): App | string {
  const manifest = readJson<Manifest>(join(root, 'package.json'));
  if (manifest === null)
    return `No package.json in ${root}: run oriel init at your app's root, or pass --dir.`;
  if (manifest === 'invalid') return `The package.json in ${root} isn't valid JSON.`;
  const dependencies = {
    ...manifest.peerDependencies,
    ...manifest.devDependencies,
    ...manifest.dependencies,
  };
  const has = (name: string): boolean => name in dependencies;
  const shadcn = readJson<Shadcn>(join(root, 'components.json'));
  const config = shadcn && shadcn !== 'invalid' ? shadcn : null;
  const tailwindInstalled = installedVersion(root, 'tailwindcss');
  const tailwindRange = dependencies.tailwindcss;
  const tailwind = tailwindInstalled
    ? (majorOf(tailwindInstalled) ?? 0) >= 4
    : (tailwindRange !== undefined && majorOf(tailwindRange) !== null && allows(tailwindRange, 4)) ||
      ['@tailwindcss/vite', '@tailwindcss/postcss', '@tailwindcss/cli'].some(has);
  const existing = CSS.filter((file) => existsSync(join(root, file)));
  const named =
    config?.tailwind?.css && existsSync(join(root, config.tailwind.css)) ? config.tailwind.css : undefined;
  const css =
    ['src', 'app', 'styles']
      .flatMap((folder) => cssUnder(root, folder, 3))
      .find((file) => ORIEL.test(read(join(root, file)) ?? '')) ??
    named ??
    existing.find((file) => TAILWIND.test(read(join(root, file)) ?? '')) ??
    existing.find((file) => !/(^|\/)oriel\.css$/.test(file)) ??
    null;
  return {
    root,
    name: manifest.name ?? 'this app',
    react: dependencies.react ?? null,
    installed: installedVersion(root, 'react'),
    tailwind,
    shadcn: config !== null,
    next: has('next'),
    css,
    named: css !== null && css === named,
    entry: ENTRIES.find((file) => existsSync(join(root, file))) ?? null,
    components: componentsOf(root, config?.aliases?.components),
  };
}
