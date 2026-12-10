import { describe, expect, it } from 'vitest';
import { awayOf, fragmentOf, headingNamesOf, namesOf } from './links.tsx';

describe('links', () => {
  it('names every heading from its text, the way a code host does, in quotes and lists too', () => {
    const text = [
      '# Basket',
      '## Where to *start*',
      '```md',
      '# Not a heading',
      '```',
      'Setup',
      '-----',
      '## Basket',
      '- item',
      '---',
      '## a &amp; b',
      '## 1 < 2 > 1',
      '## The `total` of a [link](x) and <b>bold</b>',
      '> ## Dup',
      '',
      '- ## Dup',
      '',
      '## Dup',
      '',
      'Many',
      'lines',
      '---',
      '',
      '## ![img](logo.png) Title',
      '## foo',
      '## foo-1',
      '## foo',
    ].join('\n');
    expect(headingNamesOf(text)).toEqual([
      'basket',
      'where-to-start',
      'setup',
      'basket-1',
      'a--b',
      '1--2--1',
      'the-total-of-a-link-and-bold',
      'dup',
      'dup-1',
      'dup-2',
      'manylines',
      '-title',
      'foo',
      'foo-1',
      'foo-2',
    ]);
    expect(namesOf(['Totals', 'Totals', 'Totals-1'])).toEqual(['totals', 'totals-1', 'totals-1-1']);
  });

  it('reads a fragment, and an address that leaves the app', () => {
    expect(fragmentOf('#where%20to')).toBe('where to');
    expect(fragmentOf('#')).toBeNull();
    expect(fragmentOf('a.md#top')).toBeNull();
    expect(awayOf('https://example.com')).toBe('https://example.com/');
    expect(awayOf('javascript:alert(1)')).toBeNull();
    expect(awayOf('docs/a.md')).toBeNull();
  });
});
