import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Component } from '../src/cli/index.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PAGES = join(ROOT, 'docs/src/content/docs/reference/components');
const COMPONENTS = join(ROOT, 'src/components');
export const MANIFEST = join(ROOT, 'src/cli/components.json');
const DOCS = 'https://oriel.kurvball.ca/reference/components';

const cellsOf = (line: string): string[] =>
  line
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll('\\|', '|'));

export const SLOT = /(?:data-slot="|\bslot="|'data-slot': ')([a-z][a-z-]*)["']/g;
const ATTRIBUTE = /\b(data-(?!slot\b|oriel-)[a-z][a-z-]*)=[{"]|'(data-(?!slot'|oriel-)[a-z][a-z-]*)':/g;

const plain = (cell: string): string => {
  const code = /^(`+) ?([\s\S]*?) ?\1$/.exec(cell);
  if (code && !code[2]!.includes(code[1]!)) return code[2]!;
  return cell.replaceAll(/`([^`]+)`/g, '$1');
};

const sinceIn = (text: string): string => /<Since v="([^"]+)"/.exec(text)?.[1] ?? '';

function tableOf(section: string, header: string, name: string): string[][] {
  const lines = section.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`| ${header} `));
  if (start === -1) return [];
  const width = cellsOf(lines[start]!).length;
  const rows: string[][] = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith('|')) break;
    const cells = cellsOf(line);
    if (cells.length !== width)
      throw new Error(`${name}'s ${header} table has a row of ${cells.length} cells, not ${width}: ${line}`);
    rows.push(cells);
  }
  return rows;
}

function proseOf(section: string): string {
  const body = section.split('\n').slice(1);
  const paragraphs: string[] = [];
  let current: string[] = [];
  for (const line of body) {
    if (line.startsWith('```') || line.startsWith('|')) break;
    if (line.trim() === '' || line.startsWith('<Since')) {
      if (current.length > 0) paragraphs.push(current.join(' '));
      current = [];
    } else current.push(line.trim());
  }
  if (current.length > 0) paragraphs.push(current.join(' '));
  return paragraphs.join('\n\n');
}

const firstSentence = (text: string): string => /^[\s\S]*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;

export const slugOf = (name: string): string => name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();

function sourceOf(name: string): { folder: string; source: string; stories: string } | null {
  for (const folder of readdirSync(COMPONENTS)) {
    const files = readdirSync(join(COMPONENTS, folder));
    if (!files.includes(`${name}.tsx`)) continue;
    if (!readFileSync(join(COMPONENTS, folder, `${name}.tsx`), 'utf8').includes(`export function ${name}(`))
      continue;
    const source = files
      .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file) && file !== 'reach.ts')
      .sort((left, right) => Number(right === `${name}.tsx`) - Number(left === `${name}.tsx`))
      .map((file) => readFileSync(join(COMPONENTS, folder, file), 'utf8'))
      .join('\n');
    const stories = files.includes(`${name}.stories.tsx`)
      ? readFileSync(join(COMPONENTS, folder, `${name}.stories.tsx`), 'utf8')
      : '';
    return { folder, source, stories };
  }
  return null;
}

export function manifest(): Component[] {
  const components: Component[] = [];
  for (const file of readdirSync(PAGES)
    .filter((each) => each.endsWith('.mdx'))
    .sort()) {
    const page = readFileSync(join(PAGES, file), 'utf8');
    const group = /^title: (.+)$/m.exec(page)?.[1] ?? file;
    const sections = page.split(/\n(?=## `)/).slice(1);
    for (const section of sections) {
      const name = /^## `([A-Z]\w*)`/.exec(section)?.[1];
      if (!name) continue;
      const found = sourceOf(name);
      const description = proseOf(section);
      const example = /```tsx[^\n]*\n([\s\S]*?)\n```/.exec(section)?.[1] ?? '';
      const slug = slugOf(name);
      components.push({
        name,
        group,
        summary: firstSentence(description),
        description,
        import: found?.folder === 'selection-ask' ? '@kurvball/oriel/selection-ask' : '@kurvball/oriel',
        since: sinceIn(section),
        example,
        props: tableOf(section, 'Prop', name).map(([prop, type, given, added, does]) => ({
          name: plain(prop ?? ''),
          type: plain(type ?? ''),
          default: given === 'none' || given === 'none: required' ? null : plain(given ?? ''),
          required: given === 'none: required',
          since: sinceIn(added ?? ''),
          does: does ?? '',
        })),
        words: tableOf(section, 'Word', name).map(([word, given]) => ({
          name: plain(word ?? ''),
          default: plain(given ?? ''),
        })),
        slots: [...new Set([...(found?.source ?? '').matchAll(SLOT)].map((match) => match[1]!))],
        attributes: [
          ...new Set([...(found?.source ?? '').matchAll(ATTRIBUTE)].map((match) => (match[1] ?? match[2])!)),
        ].sort(),
        states: [...(found?.stories ?? '').matchAll(/^export const (\w+)/gm)].map((match) => ({
          name: match[1]!,
          page: `#/c/${slug}/${slugOf(match[1]!)}`,
        })),
        page: `#/c/${slug}`,
        docs: `${DOCS}/${file.replace(/\.mdx$/, '')}/#${name.toLowerCase()}`,
      });
    }
  }
  return components;
}

export const manifestText = (): string => `${JSON.stringify(manifest(), null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(MANIFEST, manifestText());
  process.stdout.write(`Wrote ${manifest().length} components to src/cli/components.json.\n`);
}
