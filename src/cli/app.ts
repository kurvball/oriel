import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface App {
  root: string;
  name: string;
  react: string | null;
  tailwind: boolean;
  shadcn: boolean;
  next: boolean;
  css: string | null;
  entry: string | null;
  components: string;
}

interface Manifest {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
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
  'src/app/globals.css',
  'app/globals.css',
  'styles/globals.css',
  'src/App.css',
];

const ENTRIES = [
  'src/main.tsx',
  'src/main.jsx',
  'src/main.ts',
  'src/index.tsx',
  'src/index.jsx',
  'src/app/layout.tsx',
  'app/layout.tsx',
  'src/pages/_app.tsx',
  'pages/_app.tsx',
];

export const TAILWIND = /@import\s+['"]tailwindcss['"]/;

const read = (file: string): string | null => (existsSync(file) ? readFileSync(file, 'utf8') : null);

export const majorOf = (range: string): number | null => {
  const found = /(\d+)/.exec(range);
  return found ? Number(found[1]) : null;
};

function readJson<T>(file: string): T | null {
  const text = read(file);
  if (text === null) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function componentsOf(root: string, alias: string | undefined): string {
  const inSrc = existsSync(join(root, 'src'));
  if (alias && /^[@~]\//.test(alias)) return join(inSrc ? 'src' : '', alias.slice(2), 'oriel');
  return join(inSrc ? 'src' : '', 'components', 'oriel');
}

export function readApp(root: string): App | string {
  const manifest = readJson<Manifest>(join(root, 'package.json'));
  if (!manifest) return `No package.json in ${root}: run oriel init at your app's root, or pass --dir.`;
  const dependencies = { ...manifest.devDependencies, ...manifest.dependencies };
  const has = (name: string): boolean => name in dependencies;
  const shadcn = readJson<Shadcn>(join(root, 'components.json'));
  const tailwindMajor = majorOf(dependencies.tailwindcss ?? '');
  const tailwind =
    (tailwindMajor !== null && tailwindMajor >= 4) || has('@tailwindcss/vite') || has('@tailwindcss/postcss');
  const named = shadcn?.tailwind?.css;
  const existing = CSS.filter((file) => existsSync(join(root, file)));
  const css =
    named && existsSync(join(root, named))
      ? named
      : (existing.find((file) => TAILWIND.test(read(join(root, file)) ?? '')) ?? existing[0] ?? null);
  return {
    root,
    name: manifest.name ?? 'this app',
    react: dependencies.react ?? null,
    tailwind,
    shadcn: shadcn !== null,
    next: has('next'),
    css,
    entry: ENTRIES.find((file) => existsSync(join(root, file))) ?? null,
    components: componentsOf(root, shadcn?.aliases?.components),
  };
}
