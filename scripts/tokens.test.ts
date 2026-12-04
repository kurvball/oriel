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
      '--background',
      '--ring',
    ]) {
      expect(css.split(`${name}:`).length - 1, name).toBe(4);
    }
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
