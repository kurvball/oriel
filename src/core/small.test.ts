import { describe, expect, it } from 'vitest';
import { follow, startFollowing } from './follow.ts';
import { elapsedMs, formatElapsed, formatSize, plural } from './format.ts';
import { revealed } from './paced.ts';
import { diffLines, diffParagraphs, diffWords } from './diff.ts';

describe('formatting', () => {
  it('says elapsed time in seconds, minutes and hours', () => {
    expect([0, 999, 12_400, 63_000, 3_600_000 + 120_000].map(formatElapsed)).toEqual([
      '0s',
      '0s',
      '12s',
      '1m 3s',
      '1h 2m',
    ]);
    expect(elapsedMs('2026-01-15T12:00:00Z', '2026-01-15T12:00:05Z', 0)).toBe(5000);
    expect(elapsedMs('2026-01-15T12:00:00Z', undefined, Date.parse('2026-01-15T12:00:02Z'))).toBe(2000);
    expect(elapsedMs('not a time', undefined, 0)).toBe(0);
  });

  it('says sizes and counts', () => {
    expect([512, 2048, 15 * 1024, 3.4 * 1024 * 1024].map(formatSize)).toEqual([
      '512 B',
      '2 KB',
      '15 KB',
      '3.4 MB',
    ]);
    expect([plural(1, 'step', 'steps'), plural(14, 'step', 'steps')]).toEqual(['1 step', '14 steps']);
  });
});

describe('follow', () => {
  it('stops following when the person scrolls away, and follows again near the end or on jump', () => {
    let state = startFollowing();
    state = follow(state, { type: 'scrolled', distance: 0 });
    state = follow(state, { type: 'scrolled', distance: 300 });
    expect(state.following).toBe(false);
    state = follow(state, { type: 'scrolled', distance: 200 });
    expect(state.following).toBe(false);
    state = follow(state, { type: 'scrolled', distance: 20 });
    expect(state.following).toBe(true);
    state = follow({ following: false, distance: 400 }, { type: 'jump' });
    expect(state).toEqual({ following: true, distance: 0 });
    expect(follow(state, { type: 'measured', distance: 900 })).toEqual({ following: true, distance: 900 });
  });
});

describe('revealed', () => {
  it('reveals whole words at the pace, and never lags far behind', () => {
    const target = 'The basket total subtracts the coupon.';
    const first = revealed(target, '', 50, 90);
    expect(target.startsWith(first)).toBe(true);
    expect(first.endsWith(' ') || first === target || /\S$/.test(first)).toBe(true);
    expect(target[first.length] === undefined || target[first.length] === ' ').toBe(true);
    expect(revealed(target, first, 600, 1)).toBe(target);
  });

  it('starts again from the shared beginning when a snapshot replaces the text', () => {
    expect(revealed('Hello there', 'Help me', 0, 90).startsWith('Hel')).toBe(true);
    expect(revealed('abc', 'abc', 16)).toBe('abc');
  });
});

describe('diffWords and diffParagraphs', () => {
  it('finds the words added and removed, spaces kept with their words', () => {
    expect(diffWords('Gift messages at checkout.', 'Gift notes at checkout.')).toEqual([
      { kind: 'same', text: 'Gift ' },
      { kind: 'deleted', text: 'messages' },
      { kind: 'inserted', text: 'notes' },
      { kind: 'same', text: ' at checkout.' },
    ]);
    expect(diffWords('same', 'same')).toEqual([{ kind: 'same', text: 'same' }]);
  });

  it('pairs paragraphs by what they share, and diffs the ones that changed word by word', () => {
    const parts = diffParagraphs('One.\n\nTwo here.\n\nThree.', 'One.\n\nTwo there.\n\nNew.\n\nThree.');
    expect(parts.map((paragraph) => paragraph.map((part) => part.kind).join(','))).toEqual([
      'same',
      'same,deleted,inserted',
      'inserted',
      'same',
    ]);
  });

  it('joins a rewritten run of words into one removal and one addition', () => {
    expect(diffWords('Ship it on Monday.', 'Ship it after the review.')).toEqual([
      { kind: 'same', text: 'Ship it ' },
      { kind: 'deleted', text: 'on Monday.' },
      { kind: 'inserted', text: 'after the review.' },
    ]);
    expect(diffWords('one two', 'one three two')).toEqual([
      { kind: 'same', text: 'one ' },
      { kind: 'inserted', text: 'three ' },
      { kind: 'same', text: 'two' },
    ]);
  });

  it('pairs a changed paragraph with the one like it, not the first one free', () => {
    const parts = diffParagraphs(
      'The invoice flow never retries a payment.',
      'A new opening paragraph.\n\nThe invoice flow never retries a failed payment.',
    );
    expect(parts.map((paragraph) => paragraph.map((part) => part.kind).join(','))).toEqual([
      'inserted',
      'same,inserted,same',
    ]);
  });

  it('ignores line endings and blank edges, and caps the paragraph table', () => {
    expect(diffParagraphs('One.\r\n\r\nTwo.\n', 'One.\n\nTwo.')).toEqual([
      [{ kind: 'same', text: 'One.' }],
      [{ kind: 'same', text: 'Two.' }],
    ]);
    const start = performance.now();
    const many = (word: string) => Array.from({ length: 600 }, (_, at) => `${word} ${at}`).join('\n\n');
    const parts = diffParagraphs(many('before'), many('after'));
    expect(parts).toHaveLength(1200);
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it('gives up word by word on very long changes, rather than take long', () => {
    const start = performance.now();
    const parts = diffWords('a '.repeat(3000), 'b '.repeat(3000));
    expect(parts.map((part) => part.kind)).toEqual(['deleted', 'inserted', 'same']);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe('diffLines', () => {
  const TREE = '- main:\n  - heading "Cart" [level=1]\n  - list:\n    - listitem: Socks\n  - button "Pay"\n';

  it('numbers each line on its side and keeps the indentation', () => {
    const lines = diffLines(
      TREE,
      TREE.replace('    - listitem: Socks\n', '    - listitem: Socks\n    - listitem: Hat\n'),
    );
    expect(lines.map((line) => [line.kind, line.base, line.head])).toEqual([
      ['same', 1, 1],
      ['same', 2, 2],
      ['same', 3, 3],
      ['same', 4, 4],
      ['inserted', undefined, 5],
      ['same', 5, 6],
    ]);
    expect(lines[4]!.text).toBe('    - listitem: Hat');
  });

  it('diffs a changed line word by word when it pairs with one like it', () => {
    const lines = diffLines(TREE, TREE.replace('button "Pay"', 'button "Pay now"'));
    expect(lines.slice(4)).toEqual([
      {
        kind: 'deleted',
        text: '  - button "Pay"',
        base: 5,
        parts: [
          { kind: 'same', text: '  - button ' },
          { kind: 'deleted', text: '"Pay"' },
        ],
      },
      {
        kind: 'inserted',
        text: '  - button "Pay now"',
        head: 5,
        parts: [
          { kind: 'same', text: '  - button ' },
          { kind: 'inserted', text: '"Pay now"' },
        ],
      },
    ]);
  });

  it('leaves lines unlike each other whole, and reads an empty side as no lines', () => {
    expect(diffLines('alpha beta', 'gamma delta')).toEqual([
      { kind: 'deleted', text: 'alpha beta', base: 1 },
      { kind: 'inserted', text: 'gamma delta', head: 1 },
    ]);
    expect(diffLines('', 'one\r\ntwo')).toEqual([
      { kind: 'inserted', text: 'one', head: 1 },
      { kind: 'inserted', text: 'two', head: 2 },
    ]);
    expect(diffLines('same\n', 'same')).toEqual([{ kind: 'same', text: 'same', base: 1, head: 1 }]);
  });

  it('caps the line table', () => {
    const start = performance.now();
    const many = (word: string) => Array.from({ length: 2000 }, (_, at) => `${word} ${at}`).join('\n');
    expect(diffLines(many('before'), many('after'))).toHaveLength(4000);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
