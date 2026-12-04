import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const IMPORT = /^@import\s+['"](.+?)['"];\s*$/;

export function inlined(file: string, seen: Set<string> = new Set()): string {
  if (seen.has(file)) throw new Error(`${relative(ROOT, file)} is imported twice.`);
  seen.add(file);
  return readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => {
      const target = IMPORT.exec(line)?.[1];
      return target ? inlined(join(dirname(file), target), seen).trimEnd() : line;
    })
    .join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(ROOT, 'dist');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'styles.css'), inlined(join(ROOT, 'src/styles.css')));
  copyFileSync(join(ROOT, 'src/tokens/tokens.css'), join(out, 'tokens.css'));
  copyFileSync(join(ROOT, 'src/tokens/theme.css'), join(out, 'theme.css'));
  process.stdout.write('Wrote dist/styles.css, dist/tokens.css and dist/theme.css.\n');
}
