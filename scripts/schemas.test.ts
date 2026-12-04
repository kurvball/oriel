import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { recordingSchema, schemaText, viewModelSchema } from './schemas.ts';

const committed = (name: string) => readFileSync(new URL(`../schema/v1/${name}`, import.meta.url), 'utf8');

describe('the schemas', () => {
  it('match the run model: run `node scripts/schemas.ts` after changing it', () => {
    expect(committed('view-model.schema.json')).toBe(schemaText(viewModelSchema()));
    expect(committed('recording.schema.json')).toBe(schemaText(recordingSchema()));
  });
});
