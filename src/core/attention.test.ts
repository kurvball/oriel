import { describe, expect, it } from 'vitest';
import { mostAttention } from './attention.ts';

describe('mostAttention', () => {
  it('gives what needs the person first, then work at work, then news', () => {
    expect(mostAttention(['new', 'running', 'none'])).toBe('running');
    expect(mostAttention(['none', 'new', 'needs'])).toBe('needs');
    expect(mostAttention(['none', 'new'])).toBe('new');
    expect(mostAttention([])).toBe('none');
  });
});
