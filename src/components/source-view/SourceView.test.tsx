import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider } from '../../primitives/host.tsx';
import { linesOf, markOf, notedLines, placedNotes } from './notes.ts';
import { SourceView } from './SourceView.tsx';
import * as stories from './SourceView.stories.tsx';

const TEXT = 'const a = 1;\n\nfunction b() {\n  return a;\n}\n';

describe('SourceView', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('numbers each line, marks the one asked for, and pins each note under its first line', () => {
    const { container } = render(
      <SourceView
        path="src/b.ts"
        text={TEXT}
        line={4}
        notes={[{ start: 3, end: 5, title: 'b', text: 'Gives **a** back.' }]}
      />,
    );
    const lines = container.querySelectorAll('[data-slot="source-view-line"]');
    expect(lines).toHaveLength(5);
    expect(lines[3]!.hasAttribute('data-marked')).toBe(true);
    expect(lines[3]!.textContent).toBe('4Marked: line 4.  return a;');
    expect([...lines].map((line) => line.hasAttribute('data-noted'))).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
    const note = screen.getByRole('note', { name: 'What b does' });
    expect(note.textContent).toBe('b · lines 3 to 5Gives a back.');
    expect(lines[2]!.nextElementSibling).toBe(note);
    expect(screen.getByRole('region', { name: 'The text of src/b.ts' })).toBeTruthy();
  });

  it('leaves the notes and the highlighting out of a file cut short, and says so', () => {
    render(
      <SourceView
        path="src/b.ts"
        text={TEXT}
        truncated
        notes={[{ start: 3, end: 5, title: 'b', text: 'x' }]}
      />,
    );
    expect(screen.queryByRole('note')).toBeNull();
    expect(
      screen.getByText('Only the start of this file is shown, without highlighting or notes.'),
    ).toBeTruthy();
  });

  it('draws Markdown, switches to its source, and opens the files its links name', () => {
    const onOpenFile = vi.fn();
    const onSourceChange = vi.fn();
    const { container } = render(
      <SourceView
        path="docs/guide/README.md"
        text={
          'See [the setup](../setup.md#L4-L6), [the site](https://example.com), [a script](javascript:alert(1)), [the top](#top) and ![the logo](logo.png).'
        }
        markdown
        onOpenFile={onOpenFile}
        onSourceChange={onSourceChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'the setup' }));
    expect(onOpenFile).toHaveBeenCalledWith('docs/setup.md', 4, 6);
    expect(screen.queryByRole('button', { name: 'the site' })).toBeNull();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.querySelectorAll('[data-slot="source-view-link-text"]')).toHaveLength(3);
    expect(container.querySelector('img')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show the source' }));
    expect(onSourceChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('region', { name: 'The text of docs/guide/README.md' })).toBeTruthy();
  });

  it('draws every link as text when nothing opens files, and shows images only when the app allows them', () => {
    const { container } = render(
      <SourceView
        path="docs/README.md"
        text={'Read [the setup](setup.md) and see ![the logo](https://example.com/logo.png).'}
        markdown
        allowImage={(src) => src.startsWith('https://example.com/')}
      />,
    );
    expect(screen.queryByRole('button', { name: 'the setup' })).toBeNull();
    expect(container.querySelector('[data-slot="source-view-link-text"]')!.textContent).toBe('the setup');
    expect(container.querySelector('img')!.getAttribute('src')).toBe('https://example.com/logo.png');
  });

  it('gives no link a real address: headings scroll, lines open, the app opens the rest or they are text', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const onOpenFile = vi.fn();
    const onOpenLink = vi.fn();
    const text = [
      '# Basket',
      '',
      'See [usage](#usage), [line five](#L5), [admin](#/admin/delete), [the site](https://example.com) and [a term](# "What it means").',
      '',
      '## Usage',
      '',
      'Add a line.',
    ].join('\n');
    const { container, rerender } = render(
      <SourceView path="docs/README.md" text={text} markdown onOpenFile={onOpenFile} />,
    );
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'admin' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'the site' })).toBeNull();
    expect(container.querySelector('button[data-slot="source-view-link-text"]')!.textContent).toBe('a term');
    fireEvent.click(screen.getByRole('button', { name: 'usage' }));
    expect(scrolled.mock.contexts[0]).toBe(screen.getByRole('heading', { name: 'Usage' }));
    fireEvent.click(screen.getByRole('button', { name: 'line five' }));
    expect(onOpenFile).toHaveBeenLastCalledWith('docs/README.md', 5, undefined);
    rerender(
      <SourceView
        path="docs/README.md"
        text={text}
        markdown
        onOpenFile={onOpenFile}
        onOpenLink={onOpenLink}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'the site' }));
    expect(onOpenLink).toHaveBeenCalledWith('https://example.com/');
    HTMLElement.prototype.scrollIntoView = before;
  });

  it('names each heading as a code host does, and makes a link a button only when its heading is there', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const text = [
      '## a &amp; b',
      '',
      '## 1 < 2 > 1',
      '',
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
      '',
      '## foo',
      '## foo-1',
      '## foo',
      '',
      '[amp](#a--b) [old amp](#a-amp-b) [less](#1--2--1) [dead](#1--1) [quoted](#dup) [listed](#dup-1) [third](#dup-2) [lines](#manylines) [image](#-title) [img title](#img-title) [last foo](#foo-2)',
    ].join('\n');
    const { container } = render(<SourceView path="docs/README.md" text={text} markdown />);
    const headings = [...container.querySelectorAll('h2')];
    expect(headings).toHaveLength(10);
    for (const name of ['old amp', 'dead', 'img title'])
      expect(screen.queryByRole('button', { name })).toBeNull();
    const jumps: [string, number][] = [
      ['amp', 0],
      ['less', 1],
      ['quoted', 2],
      ['listed', 3],
      ['third', 4],
      ['lines', 5],
      ['image', 6],
      ['last foo', 9],
    ];
    for (const [name] of jumps) fireEvent.click(screen.getByRole('button', { name }));
    expect(scrolled.mock.contexts).toEqual(jumps.map(([, at]) => headings[at]));
    HTMLElement.prototype.scrollIntoView = before;
  });

  it('keeps its links, and the focus on one, when the app passes new callbacks', () => {
    const text = 'Read [the setup](setup.md#L2).';
    const { rerender } = render(
      <SourceView path="docs/README.md" text={text} markdown onOpenFile={() => undefined} />,
    );
    const link = screen.getByRole('button', { name: 'the setup' });
    link.focus();
    const onOpenFile = vi.fn();
    rerender(<SourceView path="docs/README.md" text={text} markdown onOpenFile={onOpenFile} />);
    expect(document.activeElement).toBe(link);
    fireEvent.click(link);
    expect(onOpenFile).toHaveBeenCalledWith('docs/setup.md', 2, undefined);
  });

  it('says where a line is when it can’t be marked', () => {
    const { rerender } = render(<SourceView path="docs/README.md" text={'# A\n\nB\n'} markdown line={3} />);
    expect(screen.getByText('Show the source to see line 3.')).toBeTruthy();
    rerender(<SourceView path="src/b.ts" text={TEXT} truncated line={9} />);
    expect(screen.getByText('Line 9 is past the part of this file that was loaded.')).toBeTruthy();
  });

  it('marks a range, and says when the line asked for is not in the file', () => {
    const { container, rerender } = render(<SourceView path="src/b.ts" text={TEXT} line={2} end={9} />);
    const marked = () =>
      [...container.querySelectorAll('[data-slot="source-view-line"]')].map((line) =>
        line.hasAttribute('data-marked'),
      );
    expect(marked()).toEqual([false, true, true, true, true]);
    expect(screen.getByText('Marked: lines 2 to 5, from here.')).toBeTruthy();
    rerender(<SourceView path="src/b.ts" text={TEXT} line={0} />);
    expect(marked()).toEqual([false, false, false, false, false]);
    expect(screen.getByText('This file has no line 0, so nothing is marked.')).toBeTruthy();
    expect(markOf(4, 2, 5)).toEqual({ start: 2, end: 4 });
    expect(markOf(1e20, undefined, 5)).toBeNull();
  });

  it('brings the line into view again when asked again, or when the text changes', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const { rerender } = render(<SourceView path="src/b.ts" text={TEXT} line={3} />);
    expect(scrolled).toHaveBeenCalledTimes(1);
    rerender(<SourceView path="src/b.ts" text={TEXT} line={3} />);
    expect(scrolled).toHaveBeenCalledTimes(1);
    rerender(<SourceView path="src/b.ts" text={TEXT} line={3} request={1} />);
    expect(scrolled).toHaveBeenCalledTimes(2);
    rerender(<SourceView path="src/b.ts" text={`${TEXT}// more\n`} line={3} request={1} />);
    expect(scrolled).toHaveBeenCalledTimes(3);
    HTMLElement.prototype.scrollIntoView = before;
  });

  it('keeps every note, moved to the nearest line when its lines are outside the file', () => {
    const notes = [
      { start: 0, end: 2, title: 'a', text: 'x' },
      { start: 4.6, end: 3, title: 'b', text: 'x' },
      { start: 4.6, end: 3, title: 'b', text: 'x' },
      { start: 50, end: 60, title: 'c', text: 'x' },
    ];
    const placed = placedNotes(notes, 5);
    expect(placed.map((each) => [each.start, each.end, each.moved])).toEqual([
      [1, 2, true],
      [3, 5, false],
      [3, 5, false],
      [5, 5, true],
    ]);
    expect(notedLines(placed, 5)).toEqual([false, true, true, true, true, true]);
    render(<SourceView path="src/b.ts" text={TEXT} notes={notes} />);
    expect(screen.getAllByRole('note')).toHaveLength(4);
    expect(
      screen.getAllByText('The lines this note names are outside the file, so it sits at the nearest line.'),
    ).toHaveLength(2);
  });

  it('takes only plain token names from a highlighter, and says when a file is too long to highlight', () => {
    const { container, rerender } = render(
      <SourceView
        path="src/a.ts"
        text="ab"
        highlighted={{
          lines: [
            [
              { text: 'a', token: 'keyword bad"x Upper' },
              { text: 'b', token: '"><' },
            ],
          ],
        }}
      />,
    );
    const code = container.querySelector('[data-slot="source-view-text"]')!;
    expect(code.innerHTML).toBe('<span class="oriel-code-keyword">a</span>b');
    const long = `${'x'.repeat(120_001)}\n`;
    rerender(
      <HostProvider host={{ highlighter: () => ({ lines: [] }) }}>
        <SourceView path="src/a.ts" text={long} language="ts" />
      </HostProvider>,
    );
    expect(screen.getByText('This file is too long to highlight, so it is shown plain.')).toBeTruthy();
  });

  it('says why a file has no text to show', () => {
    const { rerender } = render(<SourceView path=".env" state="withheld" />);
    expect(screen.getByText('This file is withheld, so its text isn’t shown.')).toBeTruthy();
    rerender(<SourceView path=".env" state="withheld" why="The guard keeps it from agents." />);
    expect(screen.getByText('The guard keeps it from agents.')).toBeTruthy();
    rerender(<SourceView path="a.ts" state="failed" why="gone." />);
    expect(screen.getByText('This file couldn’t be read: gone.')).toBeTruthy();
    rerender(<SourceView path="a.ts" state="loading" />);
    expect(screen.getByRole('status').textContent).toBe('Reading the file…');
    rerender(<SourceView path="a.ts" text="" />);
    expect(screen.getByText('This file is empty.')).toBeTruthy();
  });

  it('splits lines of any ending', () => {
    expect(linesOf('a\r\nb\rc\n')).toEqual(['a', 'b', 'c']);
  });
});
