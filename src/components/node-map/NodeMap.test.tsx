import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { layoutOf, pathBetween, stackOf } from './layout.ts';
import { NodeMap } from './NodeMap.tsx';
import * as stories from './NodeMap.stories.tsx';
import { fitWidth, nextCard, openedToRead, revealIn, zoomView } from './view.ts';

const node = (id: string, column: number, more: object = {}) => ({ id, title: id, column, ...more });

describe('NodeMap', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('lays cards out in columns, and folds a long column into a stack', () => {
    const many = Array.from({ length: 12 }, (_, at) => node(`file-${at}`, 1));
    const layout = layoutOf([node('a', 0), ...many], [{ from: 'a', to: 'file-11' }], [], new Set(), 9);
    expect(layout.cards.filter((card) => card.node?.column === 1)).toHaveLength(7);
    const stack = layout.cards.find((card) => card.id === stackOf('1'));
    expect(stack?.stack?.hidden).toHaveLength(5);
    expect(layout.lines.map((line) => line.id)).toEqual([`a->${stackOf('1')}`]);
    expect([layout.cards[0]!.x, layout.cards[1]!.x]).toEqual([16, 308]);
    const opened = layoutOf([node('a', 0), ...many], [], [], new Set(['1']), 9);
    expect(opened.cards.filter((card) => card.node?.column === 1)).toHaveLength(12);
  });

  it('places nodes by their row, and joins lines to a framed column', () => {
    const layout = layoutOf(
      [node('by', 0), node('in', 1), node('deep', 1, { row: 3 })],
      [
        { from: 'by', to: 'area', weight: 2 },
        { from: 'by', to: 'area', weight: 3 },
      ],
      [{ title: 'Used by' }, { id: 'area', framed: true }],
      new Set(),
      9,
    );
    expect(layout.cards.find((card) => card.id === 'deep')?.y).toBe(34 + 3 * 68);
    expect(layout.frames[0]).toMatchObject({ id: 'area', x: 300, y: 26 });
    expect(layout.lines).toHaveLength(1);
    expect(layout.lines[0]!.weight).toBe(5);
    expect(pathBetween({ x: 0, y: 0, width: 10, height: 10 }, { x: 40, y: 0, width: 10, height: 10 })).toBe(
      'M 10 5 C 34 5, 16 5, 40 5',
    );
  });

  it('fits, zooms about a point, and reveals a card out of view', () => {
    expect(fitWidth({ width: 600, height: 200 }, { width: 400, height: 300 }).scale).toBeCloseTo(0.6133, 3);
    const opened = openedToRead({ width: 1200, height: 300 }, 400, { min: 220, max: 520 });
    expect(opened.view.scale).toBe(0.85);
    const zoomed = zoomView({ x: 0, y: 0, scale: 1 }, 2, { x: 100, y: 100 });
    expect(zoomed).toEqual({ x: -100, y: -100, scale: 2 });
    const view = { x: 0, y: 0, scale: 1 };
    expect(revealIn(view, { x: 10, y: 10, width: 20, height: 20 }, { width: 100, height: 100 })).toBe(view);
    expect(revealIn(view, { x: 500, y: 10, width: 20, height: 20 }, { width: 100, height: 100 }).x).toBe(
      -460,
    );
    const rects = new Map([
      ['a', { x: 0, y: 0, width: 10, height: 10 }],
      ['b', { x: 100, y: 0, width: 10, height: 10 }],
      ['c', { x: 0, y: 100, width: 10, height: 10 }],
    ]);
    expect(nextCard(rects, 'a', 'right')).toBe('b');
    expect(nextCard(rects, 'a', 'down')).toBe('c');
    expect(nextCard(rects, 'a', 'left')).toBeNull();
  });

  it('places each card through the object model, and opens one on Enter or a click', () => {
    const onOpen = vi.fn();
    render(<NodeMap nodes={[node('a', 0), node('b', 1)]} edges={[{ from: 'a', to: 'b' }]} onOpen={onOpen} />);
    const a = screen.getByRole('button', { name: 'a' });
    expect([a.style.left, a.style.top, a.style.width, a.style.height]).toEqual([
      '16px',
      '16px',
      '220px',
      '56px',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'b' }));
    expect(onOpen).toHaveBeenCalledWith('b');
  });

  it('moves between cards with the arrow keys, and says what the card in focus is', () => {
    render(
      <NodeMap
        nodes={[node('a', 0, { about: 'The **first** one' }), node('b', 1), node('c', 1)]}
        edges={[{ from: 'a', to: 'b' }]}
      />,
    );
    const a = screen.getByRole('button', { name: 'a' });
    act(() => a.focus());
    expect(screen.getByRole('status').textContent).toBe('a · The first one');
    expect(screen.getByRole('button', { name: 'c' }).hasAttribute('data-apart')).toBe(true);
    expect(screen.getByRole('button', { name: 'b' }).hasAttribute('data-apart')).toBe(false);
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'b' }));
  });

  it('draws only the lines of the card in focus when asked to', () => {
    const { container, rerender } = render(
      <NodeMap
        nodes={[node('a', 0), node('b', 1), node('c', 1)]}
        edges={[
          { from: 'a', to: 'b' },
          { from: 'a', to: 'c' },
        ]}
        lines="near"
      />,
    );
    expect(container.querySelectorAll('[data-slot="node-map-line"]')).toHaveLength(0);
    rerender(
      <NodeMap
        nodes={[node('a', 0), node('b', 1), node('c', 1)]}
        edges={[
          { from: 'a', to: 'b' },
          { from: 'a', to: 'c' },
        ]}
        lines="near"
        focused="b"
      />,
    );
    expect(container.querySelectorAll('[data-slot="node-map-line"][data-near]')).toHaveLength(1);
  });

  it('opens a stack in place, and puts focus on the first card it held', () => {
    const onOpenedChange = vi.fn();
    const many = Array.from({ length: 10 }, (_, at) => node(`file-${at}`, 0));
    render(<NodeMap nodes={many} onOpenedChange={onOpenedChange} />);
    fireEvent.click(screen.getByRole('button', { name: '3 more Show them all' }));
    expect(onOpenedChange).toHaveBeenCalledWith(['0']);
    expect(screen.getAllByRole('button', { name: /^file-/ })).toHaveLength(10);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'file-7' }));
  });

  it('zooms with its buttons and the keys, and keeps the view on the object model', () => {
    const { container } = render(<NodeMap nodes={[node('a', 0)]} />);
    const scene = container.querySelector<HTMLElement>('[data-slot="node-map-scene"]')!;
    expect(scene.style.transform).toMatch(/^translate\(0px(, 0px)?\) scale\(1\)$/);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(scene.style.transform).toContain('scale(1.25)');
    fireEvent.keyDown(screen.getByRole('button', { name: 'a' }), { key: '0' });
    expect(scene.style.transform).toMatch(/^translate\(0px(, 0px)?\) scale\(1\)$/);
  });

  it('lists the nodes when asked, or when there are too many to draw', () => {
    const { rerender } = render(
      <NodeMap
        nodes={[node('a', 0), node('b', 1)]}
        edges={[{ from: 'a', to: 'b' }]}
        columns={[{ title: 'Start' }]}
        layout="list"
        onOpen={() => undefined}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Start' })).toBeTruthy();
    expect(screen.getByText('Leads to')).toBeTruthy();
    rerender(<NodeMap nodes={[node('a', 0), node('b', 1)]} most={1} />);
    expect(screen.getByText('2 cards are too many to draw, so they are listed.')).toBeTruthy();
    rerender(<NodeMap nodes={[]} />);
    expect(screen.getByText('Nothing to map yet.')).toBeTruthy();
    rerender(<NodeMap nodes={[]} loading />);
    expect(screen.getByRole('group', { name: 'Map' }).getAttribute('aria-busy')).toBe('true');
  });
});
