import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MANIFEST, manifest, manifestText } from './manifest.ts';

describe('the component manifest', () => {
  it('matches the reference pages and the components: run `node scripts/manifest.ts` after changing either', () => {
    expect(readFileSync(MANIFEST, 'utf8')).toBe(manifestText());
  });

  it('holds every component with its props, its states and its pages', () => {
    const components = manifest();
    expect(components.length).toBeGreaterThan(20);
    for (const component of components) {
      expect(component.summary, component.name).not.toBe('');
      expect(component.since, component.name).toMatch(/^\d+\.\d+\.\d+$/);
      expect(component.props.length, component.name).toBeGreaterThan(0);
      expect(component.states.length, component.name).toBeGreaterThan(0);
      expect(component.slots.length, component.name).toBeGreaterThan(0);
    }
    expect(components.find((each) => each.name === 'SelectionAsk')?.import).toBe(
      '@kurvball/oriel/selection-ask',
    );
  });
});
