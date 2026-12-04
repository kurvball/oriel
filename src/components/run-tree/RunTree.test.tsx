import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { child, FORKED } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { RunTree } from './RunTree.tsx';
import * as stories from './RunTree.stories.tsx';

describe('RunTree', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a keyboard tree: arrows move, right goes in, left goes out, Enter chooses', () => {
    const onSelect = vi.fn();
    render(
      <RunTree
        runs={[...FORKED, child('tests', 'Run the card tests', 'card')]}
        layout="tree"
        onSelect={onSelect}
      />,
    );
    expect(screen.getByRole('tree', { name: 'Runs' })).toBeTruthy();
    const items = screen.getAllByRole('treeitem');
    expect(items.map((item) => item.getAttribute('aria-level'))).toEqual(['1', '2', '3', '2']);
    expect(items.map((item) => item.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(items[0]!.getAttribute('aria-expanded')).toBeNull();
    expect(screen.getByRole('treeitem', { name: 'Compare the two checkouts Done' })).toBe(items[0]);
    items[0]!.focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(items[3]);
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('invoice');
  });

  it('draws lanes only in the tree layout, and says how each run joins', () => {
    const { container, rerender } = render(<RunTree runs={FORKED} layout="tree" />);
    expect(container.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(screen.getAllByText(/joins when every run beside it is done/)).toHaveLength(2);
    rerender(<RunTree runs={FORKED} layout="list" />);
    expect(container.querySelector('svg')).toBeNull();
  });
});
