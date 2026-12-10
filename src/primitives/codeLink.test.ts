import { describe, expect, it } from 'vitest';
import { codeLinkOf, linesIn } from './codeLink.ts';

describe('codeLinkOf', () => {
  it('reads a link the same way wherever it is written', () => {
    expect(codeLinkOf('../a.md', 'docs/guide/README.md')).toEqual({ path: 'docs/a.md' });
    expect(codeLinkOf('/top.md#L2', 'docs/README.md')).toEqual({ path: 'top.md', line: 2 });
    expect(codeLinkOf('a%20b.ts?raw#L3-L5', 'docs/x.md')).toEqual({ path: 'docs/a b.ts', line: 3, end: 5 });
    expect(codeLinkOf('./apps/web/total.ts#L12-20')).toEqual({
      path: 'apps/web/total.ts',
      line: 12,
      end: 20,
    });
    expect(codeLinkOf('src\\a.ts')).toEqual({ path: 'src/a.ts' });
    expect(codeLinkOf('a.ts#Lx')).toEqual({ path: 'a.ts' });
    expect(codeLinkOf('a.ts#L0')).toEqual({ path: 'a.ts', line: 0 });
  });

  it('points a bare line link at the file it is written in', () => {
    expect(codeLinkOf('#L9-L7', 'src/a.ts')).toEqual({ path: 'src/a.ts', line: 7, end: 9 });
    expect(codeLinkOf('#L4')).toBeNull();
    expect(codeLinkOf('#top', 'src/a.ts')).toBeNull();
  });

  it('refuses what is not a file in the code', () => {
    expect(codeLinkOf('')).toBeNull();
    expect(codeLinkOf('mailto:a@b.c')).toBeNull();
    expect(codeLinkOf('https://example.com/a.ts')).toBeNull();
    expect(codeLinkOf('//example.com/a.ts')).toBeNull();
    expect(codeLinkOf('../../a.ts', 'docs/x.md')).toBeNull();
    expect(codeLinkOf('a%2Fb.ts')).toBeNull();
    expect(codeLinkOf('?raw')).toBeNull();
  });

  it('reads a line or a range from a hash', () => {
    expect(linesIn('L12')).toEqual({ line: 12 });
    expect(linesIn('L12-L12')).toEqual({ line: 12 });
    expect(linesIn('L20-12')).toEqual({ line: 12, end: 20 });
    expect(linesIn('top')).toBeNull();
  });
});
