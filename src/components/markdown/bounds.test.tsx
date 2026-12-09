import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { bounded, CUT_WINDOW, MOST_LINES, MOST_MARKERS } from './bounds.ts';
import { Markdown } from './Markdown.tsx';
import { blocksOf, plainText } from './parse.ts';

const CHANGELOG = [
  '# Changelog',
  ...Array.from({ length: 800 }, (_, at) => `## [1.${at}.0]\n\n- A change, see [#${at}][1.${at}.0].`),
  ...Array.from(
    { length: 800 },
    (_, at) => `[1.${at}.0]: https://example.com/compare/v1.${at}.0...v1.${at + 1}.0`,
  ),
].join('\n\n');

const HEAVY: [string, string][] = [
  [
    'a table a thousand columns wide',
    '|' + 'a|'.repeat(1000) + '\n|' + '-|'.repeat(1000) + '\n' + 'x\n'.repeat(1000),
  ],
  ['a list nested five thousand deep', '- '.repeat(5000) + 'a'],
  ['a quote nested five thousand deep', '> '.repeat(5000) + 'a'],
  ['a list forty tabs deep in a quote', '> ' + '\t'.repeat(40) + '- a'],
  ['lines a tab deeper each', Array.from({ length: 250 }, (_, at) => '\t'.repeat(at) + '- a').join('\n')],
  ['a run of emphasis marks', '_*'.repeat(15_000)],
  ['a run of closing brackets', ']'.repeat(30_000)],
  ['a run of opening brackets', '['.repeat(30_000)],
  ['a run of code ticks', '`a``'.repeat(8000)],
  ['links that never close', '[a](b'.repeat(6000)],
  ['setext headings without a blank line', 'a\n-\n'.repeat(8000)],
  ['equals signs under one line', 'a\n' + '=\n'.repeat(16_000)],
  ['rules between lines', 'a\n---\n'.repeat(5400)],
  ['lazy lines after quotes', '> a\nb\n'.repeat(5400)],
  ['a table delimiter followed by spaces', 'a|b\n|-' + ' '.repeat(32_700) + 'x'],
  ['a definition full of emphasis', '[a]: x y ' + '_* '.repeat(15_000)],
  ['a changelog of reference links', CHANGELOG],
];

const TABLE = '| Check | Total |\n| --- | --: |\n' + '| 1 | 40.00 |\n'.repeat(450);

describe('Markdown on heavy input', () => {
  it.each(HEAVY)(
    'renders %s without running out of stack or time',
    (_, text) => {
      expect(renderToStaticMarkup(<Markdown profile="full" text={text} />).length).toBeGreaterThan(0);
    },
    5_000,
  );

  it('nests at most 32 quotes, and keeps the words of the deeper ones', () => {
    const { container } = render(<Markdown profile="full" text={'> '.repeat(100) + 'The deepest words.'} />);
    expect(container.querySelectorAll('blockquote')).toHaveLength(MOST_MARKERS);
    expect(container.textContent).toContain('The deepest words.');
  });

  it('draws a long table in parts that each keep its head, and every row', () => {
    const { blocks } = blocksOf(TABLE);
    expect(blocks.length).toBeGreaterThan(1);
    expect(blocks.every((block) => block.startsWith('| Check | Total |\n| --- | --: |'))).toBe(true);
    expect(Math.max(...blocks.map((block) => block.split('\n').length))).toBeLessThanOrEqual(
      MOST_LINES + CUT_WINDOW,
    );
    const { container } = render(<Markdown profile="full" text={TABLE} />);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(450);
    expect(container.querySelector('td:last-child')?.getAttribute('align')).toBe('right');
  });

  it('finds a reference definition across cut parts, and gives each part only the ones it uses', () => {
    const { container } = render(<Markdown profile="full" text={CHANGELOG} />);
    expect(
      container.querySelector('a[href="https://example.com/compare/v1.799.0...v1.800.0"]'),
    ).not.toBeNull();
    const { sources } = blocksOf(
      'See [one][1].\n\nSee [two][2].\n\n[1]: https://example.com/1\n[2]: https://example.com/2',
    );
    expect(sources[0]).toBe('See [one][1].\n\n[1]: https://example.com/1');
    expect(sources[1]).toBe('See [two][2].\n\n[2]: https://example.com/2');
  });

  it('shows emphasis past the thousandth run as it is written', () => {
    const { container } = render(<Markdown profile="full" text={'*a* '.repeat(600)} />);
    expect(container.querySelectorAll('em')).toHaveLength(500);
    expect(container.textContent).toContain('*a*');
  });

  it('leaves Markdown within its bounds as it is', () => {
    const text =
      '## A title\n\n> A quote with **bold**\n\n- a\n  - b\n    1. c\n\n`code` and [a link](https://example.com)';
    expect(bounded(text)).toBe(text);
  });

  it('gives the words of Markdown without its marks, a block a line', () => {
    expect(
      plainText(
        '## The fix\n\nIt takes **10%** off, see [the rules](https://example.com).\n\n- `total` rounds\n- the basket\n\n```ts\nconst a = 1;\n```\n\n| A | B |\n| - | - |\n| 1 | 2 |',
      ),
    ).toBe('The fix\nIt takes 10% off, see the rules.\ntotal rounds\nthe basket\nconst a = 1;\nA B\n1 2');
    expect(plainText('- '.repeat(5000) + 'deep')).toBe('deep');
  });
});
