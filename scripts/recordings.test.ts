import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OUT, recordings } from './recordings.ts';

describe("the playground's recordings", () => {
  it('match the fixtures: run `node scripts/recordings.ts` after changing a fixture or the reader', () => {
    const made = recordings();
    expect(
      readdirSync(OUT)
        .filter((file) => file.endsWith('.json'))
        .sort(),
    ).toEqual(Object.keys(made).sort());
    for (const [file, text] of Object.entries(made))
      expect(readFileSync(join(OUT, file), 'utf8'), file).toBe(text);
  });
});
