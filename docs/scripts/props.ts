import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const REFERENCE = join(ROOT, 'docs/src/content/docs/reference');

export function membersOf(source: string, name: string): string[] | null {
  const block = new RegExp(`export interface ${name} (?:extends [^{]+)?\\{\\n([\\s\\S]*?)\\n\\}`).exec(
    source,
  )?.[1];
  if (block === undefined) return null;
  return [...block.matchAll(/^ {2}(?:readonly )?'?([\w-]+)'?\??:/gm)].map((match) => match[1]!);
}

export function sectionOf(page: string, name: string): string | null {
  const start = page.indexOf(`## \`${name}\``);
  if (start === -1) return null;
  const next = page.indexOf('\n## ', start + 1);
  return page.slice(start, next === -1 ? undefined : next);
}

export function rowsOf(section: string, header: string): { name: string; since: boolean }[] {
  const lines = section.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`| ${header}`));
  if (start === -1) return [];
  const rows: { name: string; since: boolean }[] = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith('|')) break;
    const name = /^\|\s*`([^`]+)`/.exec(line)?.[1];
    if (name) rows.push({ name, since: line.includes('<Since') });
  }
  return rows;
}

const pagesIn = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder)
        .filter((file) => file.endsWith('.mdx'))
        .map((file) => readFileSync(join(folder, file), 'utf8'))
    : [];

export function componentProblems(root: string = ROOT): string[] {
  const pages = pagesIn(join(root, 'docs/src/content/docs/reference/components'));
  const problems: string[] = [];
  const folders = readdirSync(join(root, 'src/components'));
  for (const folder of folders) {
    const files = readdirSync(join(root, 'src/components', folder)).filter(
      (file) => /^[A-Z]\w*\.tsx$/.test(file) && !/\.(test|stories)\.tsx$/.test(file),
    );
    for (const file of files) {
      const source = readFileSync(join(root, 'src/components', folder, file), 'utf8');
      const exported = [...source.matchAll(/export function ([A-Z]\w*)\(/g)].map((match) => match[1]!);
      for (const name of exported) {
        const section = pages.map((page) => sectionOf(page, name)).find((found) => found !== null);
        if (!section) {
          problems.push(`${name} has no section in the components reference.`);
          continue;
        }
        if (!section.includes('<Since')) problems.push(`${name}'s section has no "Added in".`);
        const props = membersOf(source, `${name}Props`);
        if (!props || props.length === 0) {
          problems.push(
            `${name}'s props couldn't be read: write them as \`export interface ${name}Props { … }\`.`,
          );
          continue;
        }
        for (const [kind, header, members] of [
          ['prop', 'Prop', props],
          ['word', 'Word', membersOf(source, `${name}Words`) ?? []],
        ] as const) {
          const rows = rowsOf(section, header);
          for (const member of members) {
            const row = rows.find((each) => each.name === member);
            if (!row) problems.push(`${name}'s ${kind} \`${member}\` has no row in its reference.`);
            else if (kind === 'prop' && !row.since)
              problems.push(`${name}'s prop \`${member}\` has no "Added in".`);
          }
          for (const row of rows) {
            if (!members.includes(row.name))
              problems.push(`${name}'s reference has a row for \`${row.name}\`, a ${kind} it doesn't have.`);
          }
        }
      }
    }
  }
  return problems;
}

function valueExports(file: string, seen: Set<string> = new Set()): string[] {
  if (seen.has(file)) return [];
  seen.add(file);
  const source = readFileSync(file, 'utf8');
  const names: string[] = [];
  for (const match of source.matchAll(/export \* from '(\.[^']+)'/g))
    names.push(...valueExports(join(dirname(file), match[1]!), seen));
  for (const match of source.matchAll(/export (?:const|(?:async )?function|class) (\w+)/g))
    names.push(match[1]!);
  for (const match of source.matchAll(/export \{([^}]+)\} from/g)) {
    for (const part of match[1]!.split(',')) {
      const name = part.trim();
      if (name && !name.startsWith('type ')) names.push(name.split(/\s+as\s+/).at(-1)!);
    }
  }
  return names;
}

export function exportProblems(root: string = ROOT): string[] {
  const problems: string[] = [];
  for (const [entry, page] of [
    ['src/core/index.ts', 'core.mdx'],
    ['src/primitives/index.ts', 'hooks.mdx'],
    ['src/primitives/highlight.ts', 'hooks.mdx'],
  ] as const) {
    const text = readFileSync(join(root, 'docs/src/content/docs/reference', page), 'utf8');
    for (const name of valueExports(join(root, entry))) {
      if (!text.includes(`\`${name}\``) && !text.includes(`\`${name}(`))
        problems.push(`${name}, exported from ${entry}, isn't in reference/${page}.`);
    }
  }
  return problems;
}

const SLOT = /(?:data-slot="|\bslot="|'data-slot': ')([a-z][a-z-]*)["']/g;

export function slotProblems(root: string = ROOT): string[] {
  const folder = join(root, 'src/components');
  const found = new Set<string>();
  for (const file of readdirSync(join(root, 'src/primitives')).filter(
    (each) => each.endsWith('.tsx') && !each.includes('.test.'),
  )) {
    for (const match of readFileSync(join(root, 'src/primitives', file), 'utf8').matchAll(SLOT))
      found.add(match[1]!);
  }
  for (const name of readdirSync(folder)) {
    for (const file of readdirSync(join(folder, name)).filter(
      (each) => /\.tsx?$/.test(each) && !/\.(test|stories)\.tsx?$/.test(each) && each !== 'reach.ts',
    )) {
      for (const match of readFileSync(join(folder, name, file), 'utf8').matchAll(SLOT)) found.add(match[1]!);
    }
  }
  const page = readFileSync(join(root, 'docs/src/content/docs/reference/slots.mdx'), 'utf8');
  const documented = new Set([...page.matchAll(/^\| `([a-z][a-z-]*)`\s*\|/gm)].map((match) => match[1]!));
  return [
    ...[...found]
      .filter((slot) => !documented.has(slot))
      .map((slot) => `The slot \`${slot}\` isn't in reference/slots.mdx.`),
    ...[...documented]
      .filter((slot) => !found.has(slot))
      .map((slot) => `reference/slots.mdx lists \`${slot}\`, which no component renders.`),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = [...componentProblems(), ...exportProblems(), ...slotProblems()];
  if (problems.length > 0) {
    process.stderr.write(
      `${problems.join('\n')}\n\n${problems.length} gap(s) between the code and its reference pages.\n`,
    );
    process.exit(1);
  }
  process.stdout.write(
    `Every prop, word and export has its reference entry (${REFERENCE.replace(ROOT, '')}).\n`,
  );
}
