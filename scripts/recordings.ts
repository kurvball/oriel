import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { record } from '../src/cli/index.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FIXTURES = join(ROOT, 'test/fixtures/transcripts');
export const OUT = join(ROOT, 'playground/recordings');

export function recordings(): Record<string, string> {
  const made: Record<string, string> = {};
  for (const name of readdirSync(FIXTURES, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    const { recording } = record(join(FIXTURES, name.name, 'session.jsonl'));
    made[`${name.name}.json`] = `${JSON.stringify(recording, null, 2)}\n`;
  }
  return made;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const made = recordings();
  for (const [file, text] of Object.entries(made)) writeFileSync(join(OUT, file), text);
  process.stdout.write(`Wrote ${Object.keys(made).length} recordings to playground/recordings/.\n`);
}
