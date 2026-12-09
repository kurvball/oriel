import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { joinedIn, linesOf } from './paths.ts';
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
    render(
      <SourceView
        path="docs/guide/README.md"
        text={'See [the setup](../setup.md#L4) and [the site](https://example.com).'}
        markdown
        onOpenFile={onOpenFile}
        onSourceChange={onSourceChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'the setup' }));
    expect(onOpenFile).toHaveBeenCalledWith('docs/setup.md', 4);
    expect(screen.queryByRole('button', { name: 'the site' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show the source' }));
    expect(onSourceChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('region', { name: 'The text of docs/guide/README.md' })).toBeTruthy();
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

  it('joins a link to the file’s folder, and splits lines of any ending', () => {
    expect(joinedIn('docs/guide', '../a.md')).toEqual({ path: 'docs/a.md' });
    expect(joinedIn('docs', '/top.md#L2')).toEqual({ path: 'top.md', line: 2 });
    expect(joinedIn('docs', 'mailto:a@b.c')).toBeNull();
    expect(joinedIn('', '..')).toBeNull();
    expect(linesOf('a\r\nb\rc\n')).toEqual(['a', 'b', 'c']);
  });
});
