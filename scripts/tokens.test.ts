import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { flatten, nameOf, themeCss, tokensCss, valueOf } from './tokens.ts';
import { inlined } from './styles.ts';

const committed = (name: string) => readFileSync(new URL(`../src/tokens/${name}`, import.meta.url), 'utf8');

describe('tokens', () => {
  it('match their source files: run `pnpm tokens` after changing one', () => {
    expect(committed('tokens.css')).toBe(tokensCss());
    expect(committed('theme.css')).toBe(themeCss());
  });

  it('name base colours as shadcn does, and the rest under --oriel-', () => {
    expect(nameOf(['color', 'base', 'muted-foreground'])).toBe('--muted-foreground');
    expect(nameOf(['color', 'oriel', 'working'])).toBe('--oriel-working');
    expect(nameOf(['space', '2'])).toBe('--oriel-space-2');
    expect(valueOf({ path: [], type: 'color', value: '{color.base.destructive}' })).toBe(
      'var(--destructive)',
    );
    expect(valueOf({ path: [], type: 'fontFamily', value: ['Source Serif 4', 'serif'] })).toBe(
      "'Source Serif 4', serif",
    );
    expect(nameOf(['shadcn', 'radius'])).toBe('--radius');
    expect(tokensCss()).toContain('--radius: var(--oriel-radius-md);');
    expect(flatten({ a: { $type: 'number', b: { $value: 1 } } })).toEqual([
      { path: ['a', 'b'], type: 'number', value: 1 },
    ]);
  });

  it('every colour Oriel uses has a value in light and dark', () => {
    const css = tokensCss();
    for (const name of [
      '--oriel-working',
      '--oriel-waiting',
      '--oriel-done',
      '--oriel-failed',
      '--oriel-waiting-ink',
      '--oriel-shadow-md',
      '--background',
      '--ring',
      '--sidebar',
      '--sidebar-accent',
      '--chart-1',
    ]) {
      expect(css.split(`${name}:`).length - 1, name).toBe(4);
    }
  });

  it('write shadows, durations, curves and translucent colours as CSS', () => {
    const black = { colorSpace: 'oklch', components: [0, 0, 0], alpha: 0.2 };
    const px = (value: number) => ({ value, unit: 'px' });
    const shadow = { color: black, offsetX: px(0), offsetY: px(2), blur: px(8), spread: px(-2) };
    expect(valueOf({ path: [], type: 'shadow', value: [shadow, { ...shadow, inset: true }] })).toBe(
      '0 2px 8px -2px oklch(0 0 0 / 0.2), inset 0 2px 8px -2px oklch(0 0 0 / 0.2)',
    );
    expect(valueOf({ path: [], type: 'duration', value: { value: 120, unit: 'ms' } })).toBe('120ms');
    expect(valueOf({ path: [], type: 'cubicBezier', value: [0.2, 0, 0, 1] })).toBe(
      'cubic-bezier(0.2, 0, 0, 1)',
    );
    expect(() =>
      valueOf({ path: [], type: 'shadow', value: { ...shadow, color: '{color.base.foreground}' } }),
    ).toThrow("can't be an alias");
  });

  it('switch to the dense text scale, and take transitions to no time under reduced motion', () => {
    const css = tokensCss();
    expect(css).toContain(
      "[data-text-scale='dense'] {\n    --oriel-text-xs: 0.75rem;\n    --oriel-text-sm: 0.8125rem;",
    );
    expect(css).toContain("[data-motion='reduced'] {\n    --oriel-duration-fast: 0ms;");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\n    :root \{\n      --oriel-duration-fast: 0ms;/,
    );
    expect(css).not.toMatch(/--oriel-duration-breathe: 0ms/);
    expect(themeCss()).toContain('--shadow-oriel-md: var(--oriel-shadow-md);');
  });
});

describe('the stylesheet', () => {
  it('inlines every import once, in order, inside its layers', () => {
    const css = inlined(new URL('../src/styles.css', import.meta.url).pathname);
    expect(css.startsWith('@layer oriel.tokens, oriel;')).toBe(true);
    expect(css).not.toMatch(/@import/);
    expect(css).toContain("[data-slot='live-line-mark']");
  });
});
