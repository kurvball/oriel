import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { FileTree } from './FileTree.tsx';
import * as stories from './FileTree.stories.tsx';
import { cleanPath, foldersAbove, rowsOf, treeOf } from './tree.ts';

const FILES = [
  { path: 'src/cart/total.ts', changed: true },
  { path: 'src/cart/lines.ts' },
  { path: 'src/step-10.ts' },
  { path: 'src/step-2.ts' },
  { path: 'deep/only/inside.ts' },
  { path: '.env', withheld: true },
];

describe('FileTree', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('puts folders first, orders numbers as numbers, and folds a chain of single folders', () => {
    const root = treeOf(FILES);
    expect(root.folders.map((folder) => folder.name)).toEqual(['deep/only', 'src']);
    const rows = rowsOf(root, new Set(['src']));
    expect(rows.map((row) => row.name)).toEqual([
      'deep/only',
      'src',
      'cart',
      'step-2.ts',
      'step-10.ts',
      '.env',
    ]);
    expect(foldersAbove('a/b/c.ts')).toEqual(['a', 'a/b']);
  });

  it('opens at the current file, and marks what changed and what is withheld', () => {
    render(<FileTree files={FILES} current="src/cart/total.ts" onFile={() => undefined} />);
    const total = screen.getByRole('treeitem', { name: 'total.ts Changed' });
    expect(total.getAttribute('aria-selected')).toBe('true');
    expect(total.getAttribute('aria-level')).toBe('3');
    expect(total.tabIndex).toBe(0);
    expect(screen.getByRole('treeitem', { name: 'src' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('treeitem', { name: '.env Withheld' })).toBeTruthy();
  });

  it('opens and closes folders with the keyboard, and opens a file on Enter', () => {
    const onFile = vi.fn();
    render(<FileTree files={FILES} onFile={onFile} />);
    const deep = screen.getByRole('treeitem', { name: 'deep/only' });
    deep.focus();
    fireEvent.keyDown(deep, { key: 'ArrowRight' });
    expect(deep.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(deep, { key: 'ArrowRight' });
    const inside = screen.getByRole('treeitem', { name: 'inside.ts' });
    expect(document.activeElement).toBe(inside);
    fireEvent.keyDown(inside, { key: 'Enter' });
    expect(onFile).toHaveBeenCalledWith('deep/only/inside.ts');
    fireEvent.keyDown(inside, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(deep);
    fireEvent.keyDown(deep, { key: 'ArrowLeft' });
    expect(deep.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('treeitem', { name: 'inside.ts' })).toBeNull();
  });

  it('reads every path the same way, and keeps a file and a folder of one name apart', () => {
    const messy = [
      { path: './src/a.ts' },
      { path: '/src/b.ts' },
      { path: 'src\\c.ts' },
      { path: 'src/dir/' },
      { path: 'a' },
      { path: 'a/b.ts' },
      { path: 'a/b.ts' },
    ];
    expect(cleanPath('./src//x/../a.ts')).toEqual({ path: 'src/a.ts', folder: false });
    expect(cleanPath('src\\dir\\')).toEqual({ path: 'src/dir', folder: true });
    expect(rowsOf(treeOf(messy), new Set(['a', 'src'])).map((row) => row.key)).toEqual([
      'd:a',
      'f:a/b.ts',
      'd:src',
      'd:src/dir',
      'f:src/a.ts',
      'f:src/b.ts',
      'f:src/c.ts',
      'f:a',
    ]);
    const onFile = vi.fn();
    const { rerender } = render(<FileTree files={messy} current="/src/a.ts" onFile={onFile} />);
    const a = screen.getByRole('treeitem', { name: 'a.ts' });
    expect(a.getAttribute('aria-selected')).toBe('true');
    expect(a.tabIndex).toBe(0);
    expect(screen.getByRole('treeitem', { name: 'dir' }).getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(a);
    expect(onFile).toHaveBeenCalledWith('./src/a.ts');
    rerender(<FileTree files={messy} current="src/b.ts" onFile={onFile} />);
    expect(screen.getByRole('treeitem', { name: 'b.ts' }).tabIndex).toBe(0);
    expect(screen.getByRole('treeitem', { name: 'a.ts' }).tabIndex).toBe(-1);
  });

  it('says so when there are no files', () => {
    render(<FileTree files={[]} onFile={() => undefined} />);
    expect(screen.getByText('No files.')).toBeTruthy();
  });
});
