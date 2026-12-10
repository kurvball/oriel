import { describe, expect, it } from 'vitest';
import { awayOf, fragmentOf, headingsOf, slugOf } from './links.tsx';

describe('links', () => {
  it('names headings the way a code host does, outside code fences', () => {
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
    ].join('\n');
    expect([...headingsOf(text)]).toEqual(['basket', 'where-to-start', 'setup', 'basket-1']);
    expect(slugOf(' The `total` of a [link](x) ')).toBe('the-total-of-a-linkx');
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
