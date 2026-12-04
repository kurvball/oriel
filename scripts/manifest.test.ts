import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MANIFEST, SLOT, manifest, manifestText } from './manifest.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

describe('the component manifest', () => {
  it('matches the reference pages and the components: run `node scripts/manifest.ts` after changing either', () => {
    expect(readFileSync(MANIFEST, 'utf8')).toBe(manifestText());
  });

  it('holds every component with its props, its states and its pages', () => {
    const components = manifest();
    expect(components.length).toBeGreaterThan(20);
    for (const component of components) {
      expect(component.summary, component.name).not.toBe('');
      expect(component.example, component.name).not.toBe('');
      expect(component.since, component.name).toMatch(/^(\d+\.\d+\.\d+|unreleased)$/);
      expect(component.props.length, component.name).toBeGreaterThan(0);
      for (const prop of component.props)
        expect(prop.since, `${component.name}.${prop.name}`).toMatch(/^(\d+\.\d+\.\d+|unreleased)$/);
      expect(component.states.length, component.name).toBeGreaterThan(0);
      expect(component.slots.length, component.name).toBeGreaterThan(0);
    }
    const word = (component: string, name: string) =>
      components.find((each) => each.name === component)?.words.find((each) => each.name === name)?.default;
    expect(word('StatusWord', 'statuses')).toBe(
      'Working, Waiting on you, Done, Failed, Stopped, Blocked, Going ahead, Your call',
    );
    expect(word('Steps', 'count')).toBe('(count) => `${count} steps`');
    expect(word('TextDiff', 'unchanged')).toBe('(count) => `${count} unchanged lines`, or 1 unchanged line');
    expect(components.find((each) => each.name === 'SelectionAsk')?.import).toBe(
      '@kurvball/oriel/selection-ask',
    );
  });

  it('names the same slots as the slots reference page', () => {
    const listed = new Set(
      [
        ...readFileSync(join(ROOT, 'docs/src/content/docs/reference/slots.mdx'), 'utf8').matchAll(
          /^\| `([a-z][a-z-]*)`\s*\|/gm,
        ),
      ].map((match) => match[1]!),
    );
    const shared = new Set(
      readdirSync(join(ROOT, 'src/primitives'))
        .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
        .flatMap((file) =>
          [...readFileSync(join(ROOT, 'src/primitives', file), 'utf8').matchAll(SLOT)].map(
            (match) => match[1]!,
          ),
        ),
    );
    const found = new Set(manifest().flatMap((component) => component.slots));
    expect([...found].filter((slot) => !listed.has(slot))).toEqual([]);
    expect([...listed].filter((slot) => !found.has(slot) && !shared.has(slot))).toEqual([]);
  });
});
