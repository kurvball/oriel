import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { bounded, MOST_LINES, MOST_MARKERS } from './bounds.ts';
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

const lines = (count: number, line: (at: number) => string): string =>
  Array.from({ length: count }, (_, at) => line(at)).join('\n');

const DEFINED = lines(100, (at) => `[d${at}]: https://example.com/${'x'.repeat(1000)}${at}`);

const usingAll = (blocks: number): string =>
  lines(blocks, () => lines(100, (at) => `[x][d${at}]`).replaceAll('\n', ' ') + '\n') + '\n' + DEFINED;

const USING_ALL = usingAll(2000);

const USING_ONE = lines(2000, (block) => `[x][d${block % 100}] in block ${block}.\n`) + '\n' + DEFINED;

const HEAVY: [string, string][] = [
  [
    'a table a thousand columns wide',
    '|' + 'a|'.repeat(1000) + '\n|' + '-|'.repeat(1000) + '\n' + 'x\n'.repeat(1000),
  ],
  [
    'a table head ten thousand columns wide over ten thousand rows',
    '|' + 'a|'.repeat(10_000) + '\n|' + '-|'.repeat(10_000) + '\n' + 'x\n'.repeat(10_000),
  ],
  ['a list nested five thousand deep', '- '.repeat(5000) + 'a'],
  ['a quote nested five thousand deep', '> '.repeat(5000) + 'a'],
  ['a list forty tabs deep in a quote', '> ' + '\t'.repeat(40) + '- a'],
  ['lines a tab deeper each', Array.from({ length: 250 }, (_, at) => '\t'.repeat(at) + '- a').join('\n')],
  ['a run of emphasis marks', '_*'.repeat(15_000)],
  ['a run of closing brackets', ']'.repeat(30_000)],
  ['a run of opening brackets', '['.repeat(30_000)],
  ['a run of code ticks', '`a``'.repeat(8000)],
  [
    '999 tick runs each longer than the last',
    lines(999, (at) => '`'.repeat(at + 1) + 'a').replaceAll('\n', ' '),
  ],
  ['links that never close', '[a](b'.repeat(24_000)],
  ['more links that never close', '[a](b'.repeat(60_000)],
  ['link titles that never close', '[a](b "'.repeat(50_000)],
  ['footnote calls with one definition', '[^a]'.repeat(50_000) + '\n\n[^a]: x'],
  ['setext headings without a blank line', 'a\n-\n'.repeat(20_000)],
  ['equals signs under one line', 'a\n' + '=\n'.repeat(16_000)],
  ['rules between lines', 'a\n---\n'.repeat(5400)],
  ['lazy lines after quotes', '> a\nb\n'.repeat(20_000)],
  ['a list of quotes', '- > a\n'.repeat(20_000)],
  ['quotes in quotes with lazy lines', '> > a\n> b\n'.repeat(20_000)],
  ['setext headings in a quote', '> a\n> -\n'.repeat(20_000)],
  ['a long list', '- item\n'.repeat(20_000)],
  ['a table delimiter followed by spaces', 'a|b\n|-' + ' '.repeat(32_700) + 'x'],
  ['a definition full of emphasis', '[a]: x y ' + '_* '.repeat(15_000)],
  ['a changelog of reference links', CHANGELOG],
  ['two thousand blocks each using one of a hundred long definitions', USING_ONE],
  ['two hundred blocks each using a hundred long definitions', usingAll(200)],
];

const TABLE = '| Check | Total |\n| --- | --: |\n' + '| 1 | 40.00 |\n'.repeat(450);

const shown = (text: string) => render(<Markdown profile="full" text={text} />).container;

describe('Markdown on heavy input', () => {
  it.each(HEAVY)(
    'renders %s without running out of stack or time',
    (_, text) => {
      expect(renderToStaticMarkup(<Markdown profile="full" text={text} />).length).toBeGreaterThan(0);
    },
    10_000,
  );

  it.each([
    ['setext headings without a blank line', 'a\n-\n'.repeat(40_000)],
    ['links that never close', '[a](b'.repeat(60_000)],
    ['two hundred blocks each using a hundred long definitions', usingAll(200)],
  ])(
    'reads the words of %s without running out of time',
    (_, text) => {
      expect(plainText(text).length).toBeGreaterThan(0);
    },
    10_000,
  );

  it('keeps each block short when two thousand blocks use a hundred long definitions', () => {
    const { groups, definitions } = blocksOf(USING_ALL);
    expect(groups).toHaveLength(2001);
    expect(definitions.size).toBe(100);
    expect(Math.max(...groups.slice(0, -1).map(([piece]) => piece!.source.length))).toBeLessThan(5000);
    const sources = groups.reduce((all, [piece]) => all + piece!.source.length, 0);
    expect(sources).toBeLessThan(4 * USING_ALL.length);
  });

  it('nests at most 32 quotes, and keeps the words of the deeper ones', () => {
    const container = shown('> '.repeat(100) + 'The deepest words.');
    expect(container.querySelectorAll('blockquote')).toHaveLength(MOST_MARKERS);
    expect(container.textContent).toContain('The deepest words.');
  });

  it('keeps a long table whole, with every row and its alignment', () => {
    const container = shown(TABLE);
    expect(container.querySelectorAll('table')).toHaveLength(1);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(450);
    expect(container.querySelector('td:last-child')?.getAttribute('align')).toBe('right');
  });

  it('cuts a long list, quote or alert only where it closes, and draws it as one', () => {
    const list = shown('- item\n'.repeat(MOST_LINES * 3));
    expect(list.querySelectorAll('ul')).toHaveLength(1);
    expect(list.querySelectorAll('li')).toHaveLength(MOST_LINES * 3);
    expect(list.querySelector('li p')).toBeNull();

    const loose = shown('- item\n\n'.repeat(MOST_LINES * 2));
    expect(loose.querySelectorAll('ul')).toHaveLength(1);
    expect(loose.querySelectorAll('li > p')).toHaveLength(MOST_LINES * 2);

    const looseLate = shown('- item\n'.repeat(MOST_LINES * 2) + '\n- last');
    expect(looseLate.querySelectorAll('ul')).toHaveLength(1);
    expect(looseLate.querySelectorAll('li > p')).toHaveLength(MOST_LINES * 2 + 1);

    const quote = shown('> line\n'.repeat(MOST_LINES * 3));
    expect(quote.querySelectorAll('blockquote')).toHaveLength(1);

    const alert = shown('> [!NOTE]\n' + '> line\n'.repeat(MOST_LINES * 3));
    expect(alert.querySelectorAll('[data-slot="markdown-alert"]')).toHaveLength(1);
    expect(alert.querySelectorAll('[data-slot="markdown-alert-title"]')).toHaveLength(1);
  });

  it('never cuts inside a list item’s fence, its later lines or a deeper list', () => {
    const fenced = shown(
      '- item\n\n  ```\n' + lines(300, (at) => `  line ${at}`) + '\n  ```\n\n  tail text\n- next',
    );
    expect(fenced.querySelectorAll('ul')).toHaveLength(1);
    expect(fenced.querySelectorAll('ul > li')).toHaveLength(2);
    expect(fenced.querySelectorAll('pre')).toHaveLength(1);
    expect(fenced.querySelector('ul > li:first-child')?.textContent).toContain('tail text');

    const nested = shown('- top\n' + lines(300, (at) => `    - sub ${at}`));
    expect(nested.querySelectorAll('ul')).toHaveLength(2);
    expect(nested.querySelectorAll(':scope > div > ul > li')).toHaveLength(1);
    expect(nested.querySelectorAll('ul ul > li')).toHaveLength(300);
  });

  it('never gives a table’s head to what follows it', () => {
    const heading = shown('| A | B |\n| - | - |\n' + '| 1 | 2 |\n'.repeat(198) + '## Heading');
    expect(heading.querySelectorAll('tbody tr')).toHaveLength(198);
    expect(heading.querySelector('h2')?.textContent).toBe('Heading');

    const item = shown(
      '1. First\n\n   | A | B |\n   | - | - |\n   | 1 | 2 |\n\n' +
        lines(110, (at) => `   Words ${at}.\n`) +
        '\n2. Second',
    );
    expect(item.querySelectorAll('table')).toHaveLength(1);
    expect(item.querySelectorAll('tr')).toHaveLength(2);
    expect(item.querySelectorAll('ol > li')).toHaveLength(2);
    expect(item.querySelectorAll('li p')).toHaveLength(112);

    const setext = shown('a | b\n---\n' + lines(260, (at) => `line ${at}`));
    expect(setext.querySelector('table')).toBeNull();
    expect(setext.querySelector('h2')?.textContent).toBe('a | b');

    const quoted = shown('> | A | B |\n> | - | - |\n' + '> | 1 | 2 |\n'.repeat(250) + '>\n> Words after.');
    expect(quoted.querySelectorAll('blockquote')).toHaveLength(1);
    expect(quoted.querySelectorAll('table')).toHaveLength(1);
    expect(quoted.querySelectorAll('tbody tr')).toHaveLength(250);
    expect(quoted.querySelector('blockquote > p')?.textContent).toBe('Words after.');
  });

  it('keeps code spans, links and bold whole however many there are', () => {
    const list = shown(lines(150, (at) => `- \`user_account_id_${at}\` in my_table_name and **bold**`));
    const codes = [...list.querySelectorAll('code')].map((code) => code.textContent);
    expect(codes).toEqual(Array.from({ length: 150 }, (_, at) => `user_account_id_${at}`));
    expect(list.querySelectorAll('strong')).toHaveLength(150);
    expect(list.textContent).toContain('in my_table_name and');

    const table = shown('| A | B |\n| - | - |\n' + '| <https://e.com/a_b_c> | x |\n'.repeat(190));
    const hrefs = [...table.querySelectorAll('a')].map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(Array.from({ length: 190 }, () => 'https://e.com/a_b_c'));

    const spoken = plainText(lines(400, (at) => `Run \`npm test\` then \`npm run ${at}\`.\n`));
    expect(spoken).not.toContain('`');
    expect(spoken.split('\n')[399]).toBe('Run npm test then npm run 399.');
  });

  it('shows emphasis past its budget as it is written', () => {
    const container = shown('*a* '.repeat(2500));
    const marked = container.querySelectorAll('em').length;
    expect(marked).toBeGreaterThan(1000);
    expect(marked).toBeLessThan(2500);
    expect(container.textContent).toContain('*a*');
  });

  it('finds a reference definition across cut parts, and gives each part only the ones it uses', () => {
    const container = shown(CHANGELOG);
    expect(
      container.querySelector('a[href="https://example.com/compare/v1.799.0...v1.800.0"]'),
    ).not.toBeNull();
    const { groups, definitions } = blocksOf(
      'See [one][1].\n\nSee [two][2].\n\n[1]: https://example.com/1\n[2]: https://example.com/2',
    );
    const [one, two] = groups.map(([piece]) => piece!.source);
    expect(one).toMatch(/^See \[one\]\[1\]\.\n\n\[1\]: #\w+$/);
    expect(two).toMatch(/^See \[two\]\[2\]\.\n\n\[2\]: #\w+$/);
    expect(definitions.get(one!.split(': ')[1]!)?.url).toBe('https://example.com/1');
  });

  it('keeps indentation past its bound inside indented code', () => {
    const container = shown('Words.\n\n' + ' '.repeat(140) + 'y');
    expect(container.querySelector('pre')?.textContent).toContain(' '.repeat(136) + 'y');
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
    expect(plainText('![A chart][r]\n\n[r]: https://example.com/chart.png')).toBe('A chart');
    expect(plainText('<div>\nBlock words here\n</div>')).toContain('Block words here');
  });
});
