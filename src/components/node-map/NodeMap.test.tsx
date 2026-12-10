import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { cardOf, cleanNodes, columnCount, layoutOf, linksOf, pathBetween, stackOf } from './layout.ts';
import { NodeMap } from './NodeMap.tsx';
import * as stories from './NodeMap.stories.tsx';
import { fitWidth, nearestCard, nextCard, openedToRead, revealIn, zoomView } from './view.ts';

const node = (id: string, column: number, more: object = {}) => ({ id, title: id, column, ...more });

const sceneOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="node-map-scene"]')!;

const measured = (width: number) =>
  vi.stubGlobal(
    'ResizeObserver',
    class {
      told: (entries: { contentRect: { width: number } }[]) => void;
      constructor(told: (entries: { contentRect: { width: number } }[]) => void) {
        this.told = told;
      }
      observe() {
        this.told([{ contentRect: { width } }]);
      }
      disconnect() {}
    },
  );

const GRID = [0, 1, 2, 3, 4, 5].flatMap((column) =>
  [0, 1, 2, 3].map((row) => node(`n${column}-${row}`, column)),
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('NodeMap', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('lays cards out in columns, and folds a long column into a stack that folds back', () => {
    const many = Array.from({ length: 12 }, (_, at) => node(`file-${at}`, 1));
    const layout = layoutOf([node('a', 0), ...many], [{ from: 'a', to: 'file-11' }], [], new Set(), 9);
    expect(layout.cards.filter((card) => card.node?.column === 1)).toHaveLength(7);
    const stack = layout.cards.find((card) => card.id === stackOf(1));
    expect(stack?.stack?.hidden).toHaveLength(5);
    expect(layout.lines.map((line) => [line.from, line.to])).toEqual([[cardOf('a'), stackOf(1)]]);
    expect([layout.cards[0]!.x, layout.cards[1]!.x]).toEqual([16, 308]);
    const opened = layoutOf([node('a', 0), ...many], [], [], new Set([1]), 9);
    expect(opened.cards.filter((card) => card.node?.column === 1)).toHaveLength(12);
    expect(opened.cards.find((card) => card.id === stackOf(1))?.stack).toMatchObject({ opened: true });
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
    expect(layout.cards.find((card) => card.node?.id === 'deep')?.y).toBe(34 + 3 * 68);
    expect(layout.frames[0]).toMatchObject({ x: 300, y: 26 });
    expect(layout.lines).toHaveLength(1);
    expect(layout.lines[0]!.weight).toBe(5);
    expect(pathBetween({ x: 0, y: 0, width: 10, height: 10 }, { x: 40, y: 0, width: 10, height: 10 })).toBe(
      'M 10 5 C 34 5, 16 5, 40 5',
    );
  });

  it('keeps every node id, even one that reads like a key of its own', () => {
    const odd = ['\u0000stack:1', stackOf(1), '["frame",1]', cardOf('a')];
    const many = Array.from({ length: 12 }, (_, at) => node(`c1-${at}`, 1));
    const nodes = [...odd.map((id) => node(id, 0)), ...many];
    expect(cleanNodes(nodes).map((each) => each.id)).toEqual([...odd, ...many.map((each) => each.id)]);
    const layout = layoutOf(nodes, [{ from: stackOf(1), to: 'c1-11' }], [{}, { framed: true }], new Set(), 9);
    expect(layout.cards.filter((card) => card.node).map((card) => card.node!.id)).toEqual([
      ...odd,
      ...many.slice(0, 7).map((each) => each.id),
    ]);
    expect(new Set(layout.cards.map((card) => card.id)).size).toBe(layout.cards.length);
    expect(layout.lines.map((line) => [line.from, line.to])).toEqual([[cardOf(stackOf(1)), stackOf(1)]]);
    const onOpen = vi.fn();
    const { container } = render(<NodeMap nodes={nodes} onOpen={onOpen} />);
    expect(container.querySelectorAll('[data-slot="node-map-card"]')).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: stackOf(1) }));
    expect(onOpen).toHaveBeenCalledWith(stackOf(1));
  });

  it('keeps a node whose id is a number apart from an unnamed framed column', () => {
    const layout = layoutOf(
      [node('0', 0), node('1', 1), node('2', 1)],
      [{ from: '0', to: '1' }],
      [{}, { framed: true }],
      new Set(),
      9,
    );
    expect(layout.lines.map((line) => [line.from, line.to])).toEqual([[cardOf('0'), cardOf('1')]]);
  });

  it('takes bad columns, rows, weights and repeated ids without throwing', () => {
    const clean = cleanNodes([
      node('a', 1.7),
      node('b', Number.NaN, { row: -2 }),
      node('a', 4),
      node('c', -3, { row: 2.5 }),
    ]);
    expect(clean.map((each) => [each.id, each.column, each.row])).toEqual([
      ['a', 1, undefined],
      ['b', 0, 0],
      ['c', 0, 2],
    ]);
    const layout = layoutOf(clean, [{ from: 'a', to: 'b', weight: Number.NaN }], [], new Set(), 9);
    expect(layout.lines[0]!.weight).toBe(1);
    const huge = Array.from({ length: 200_000 }, (_, at) => node(`n${at}`, at % 7));
    expect(columnCount(cleanNodes(huge), [])).toBe(7);
    const { links } = linksOf(
      clean,
      [
        { from: 'a', to: 'ghost' },
        { from: 'a', to: 'b' },
      ],
      [],
    );
    expect(links.get('a')).toEqual({ to: ['b'], from: [] });
  });

  it('fits, zooms about a point, reveals a card out of view, and finds the nearest card', () => {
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
    expect(nearestCard(rects, { x: 90, y: 5, width: 10, height: 10 })).toBe('b');
  });

  it('places each card through the object model, opens one on a click, and keeps one tab stop', () => {
    const onOpen = vi.fn();
    render(<NodeMap nodes={[node('a', 0), node('b', 1)]} edges={[{ from: 'a', to: 'b' }]} onOpen={onOpen} />);
    const a = screen.getByRole('button', { name: 'a' });
    expect([a.style.left, a.style.top, a.style.width, a.style.height]).toEqual([
      '16px',
      '16px',
      '220px',
      '56px',
    ]);
    expect([a.tabIndex, screen.getByRole('button', { name: 'b' }).tabIndex]).toEqual([0, -1]);
    fireEvent.click(screen.getByRole('button', { name: 'b' }));
    expect(onOpen).toHaveBeenCalledWith('b');
  });

  it('opens a card cut off at the edge on a click, and moves the map only for the keyboard', () => {
    measured(704);
    const onOpen = vi.fn();
    const { container } = render(<NodeMap nodes={GRID} onOpen={onOpen} />);
    const before = sceneOf(container).style.transform;
    const cut = screen.getByRole('button', { name: 'n2-0' });
    fireEvent.pointerDown(cut);
    act(() => cut.focus());
    fireEvent.click(cut);
    expect(onOpen).toHaveBeenCalledWith('n2-0');
    expect(sceneOf(container).style.transform).toBe(before);
    act(() => screen.getByRole('button', { name: 'n5-0' }).focus());
    expect(sceneOf(container).style.transform).not.toBe(before);
  });

  it('describes each card by what it is about and what it connects to, and the map by its keys', () => {
    const { container } = render(
      <NodeMap
        nodes={[node('a', 0, { about: 'The **first** one' }), node('b', 1), node('c', 1)]}
        edges={[{ from: 'a', to: 'b' }]}
      />,
    );
    const a = screen.getByRole('button', { name: 'a' });
    const description = document.getElementById(a.getAttribute('aria-describedby')!)!;
    expect(description.textContent).toBe('The first one Leads to b');
    const group = screen.getByRole('group', { name: 'Map' });
    expect(document.getElementById(group.getAttribute('aria-describedby')!)!.textContent).toContain(
      'Arrow keys move',
    );
    act(() => a.focus());
    const status = container.querySelector('[data-slot="node-map-status"]')!;
    expect([status.getAttribute('aria-hidden'), status.textContent]).toEqual(['true', 'a · The first one']);
    expect(screen.getByRole('button', { name: 'c' }).hasAttribute('data-apart')).toBe(true);
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'b' }));
  });

  it('lets the keyboard win over a resting pointer until the pointer moves', () => {
    const { container } = render(
      <NodeMap nodes={[node('a', 0), node('b', 1), node('c', 1)]} edges={[{ from: 'a', to: 'b' }]} />,
    );
    const canvas = container.querySelector('[data-slot="node-map-canvas"]')!;
    const c = screen.getByRole('button', { name: 'c' });
    fireEvent.pointerMove(canvas);
    fireEvent.pointerEnter(c);
    expect(c.hasAttribute('data-on')).toBe(true);
    const a = screen.getByRole('button', { name: 'a' });
    act(() => a.focus());
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'b' }).hasAttribute('data-on')).toBe(true);
    expect(c.hasAttribute('data-on')).toBe(false);
  });

  it('draws only the lines of the card in focus when asked to, and takes null for nothing in focus', () => {
    const edges = [
      { from: 'a', to: 'b' },
      { from: 'a', to: 'c' },
    ];
    const nodes = [node('a', 0), node('b', 1), node('c', 1)];
    const { container, rerender } = render(<NodeMap nodes={nodes} edges={edges} lines="near" />);
    expect(container.querySelectorAll('[data-slot="node-map-line"]')).toHaveLength(0);
    rerender(<NodeMap nodes={nodes} edges={edges} lines="near" focused="b" />);
    expect(container.querySelectorAll('[data-slot="node-map-line"][data-near]')).toHaveLength(1);
    act(() => screen.getByRole('button', { name: 'c' }).focus());
    rerender(<NodeMap nodes={nodes} edges={edges} lines="near" focused={null} />);
    expect(container.querySelectorAll('[data-slot="node-map-line"]')).toHaveLength(0);
  });

  it('brings a card held in focus from outside into view when it mounts', () => {
    measured(704);
    const plain = render(<NodeMap nodes={GRID} />);
    const before = sceneOf(plain.container).style.transform;
    plain.unmount();
    const { container } = render(<NodeMap nodes={GRID} focused="n5-3" />);
    expect(sceneOf(container).style.transform).not.toBe(before);
  });

  it('opens a stack in place, keeps the view, puts focus on the first card it held, and folds it back', () => {
    const onOpenedChange = vi.fn();
    const many = Array.from({ length: 10 }, (_, at) => node(`file-${at}`, 0));
    const { container } = render(<NodeMap nodes={many} onOpenedChange={onOpenedChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const zoomed = sceneOf(container).style.transform;
    fireEvent.click(screen.getByRole('button', { name: '3 more Show them all' }));
    expect(onOpenedChange).toHaveBeenLastCalledWith([0]);
    expect(screen.getAllByRole('button', { name: /^file-/ })).toHaveLength(10);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'file-7' }));
    expect(sceneOf(container).style.transform).toBe(zoomed);
    fireEvent.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(onOpenedChange).toHaveBeenLastCalledWith([]);
    expect(screen.getAllByRole('button', { name: /^file-/ })).toHaveLength(7);
  });

  it('forgets a stack it was asked to open when the app holds it shut', () => {
    const many = Array.from({ length: 10 }, (_, at) => node(`file-${at}`, 0));
    const { rerender } = render(<NodeMap nodes={many} opened={[]} onOpenedChange={() => undefined} />);
    const stack = screen.getByRole('button', { name: '3 more Show them all' });
    act(() => stack.focus());
    fireEvent.click(stack);
    expect(screen.getAllByRole('button', { name: /^file-/ })).toHaveLength(7);
    rerender(<NodeMap nodes={many} opened={[0]} onOpenedChange={() => undefined} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show fewer' }));
  });

  it('moves focus to the nearest card when the card in focus goes away', () => {
    const { rerender } = render(<NodeMap nodes={[node('a', 0), node('b', 1)]} />);
    act(() => screen.getByRole('button', { name: 'b' }).focus());
    rerender(<NodeMap nodes={[node('a', 0)]} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'a' }));
  });

  it('zooms with its buttons and the keys, and keeps the view on the object model', () => {
    const { container } = render(<NodeMap nodes={[node('a', 0)]} />);
    const scene = sceneOf(container);
    expect(scene.style.transform).toMatch(/^translate\(0px(, 0px)?\) scale\(1\)$/);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(scene.style.transform).toContain('scale(1.25)');
    fireEvent.keyDown(screen.getByRole('button', { name: 'a' }), { key: '0' });
    expect(scene.style.transform).toMatch(/^translate\(0px(, 0px)?\) scale\(1\)$/);
  });

  it('lists the nodes when asked, or when there are too many to draw, and leaves out lines to nothing', () => {
    const { rerender } = render(
      <NodeMap
        nodes={[node('a', 0), node('b', 1)]}
        edges={[
          { from: 'a', to: 'b' },
          { from: 'a', to: 'ghost' },
        ]}
        columns={[{ title: 'Start' }]}
        layout="list"
        onOpen={() => undefined}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Start' })).toBeTruthy();
    expect(screen.getByText('Leads to').textContent).toBe('Leads to b');
    rerender(<NodeMap nodes={[node('a', 0), node('b', 1)]} most={1} />);
    expect(screen.getByText('2 cards are too many to draw, so they are listed.')).toBeTruthy();
    rerender(<NodeMap nodes={[]} />);
    expect(screen.getByText('Nothing to map yet.')).toBeTruthy();
    rerender(<NodeMap nodes={[]} loading />);
    expect(screen.getByRole('group', { name: 'Map' }).getAttribute('aria-busy')).toBe('true');
  });

  it('keeps a column named by an id apart from an unnamed column at that index', () => {
    const many = (column: number) => Array.from({ length: 12 }, (_, at) => node(`c${column}-${at}`, column));
    const columns = [{ id: '1', framed: true }, { framed: true }];
    const layout = layoutOf([...many(0), ...many(1)], [], columns, new Set(['1']), 9);
    const stacks = layout.cards.filter((card) => card.stack);
    expect(stacks.map((card) => card.stack!.key)).toEqual(['1', 1]);
    expect(new Set(stacks.map((card) => card.id)).size).toBe(2);
    expect(new Set(layout.frames.map((frame) => frame.id)).size).toBe(2);
    expect(stacks.map((card) => card.stack!.opened)).toEqual([true, false]);
    expect(layout.cards.filter((card) => card.node)).toHaveLength(12 + 7);
  });

  it('brings the stack back into view when it folds again', () => {
    measured(704);
    const many = Array.from({ length: 30 }, (_, at) => node(`file-${at}`, 0));
    const { container } = render(<NodeMap nodes={many} />);
    const shift = () =>
      Number(/translate\([^,]+, (-?[\d.]+)px\)/.exec(sceneOf(container).style.transform)?.[1] ?? 0);
    fireEvent.click(screen.getByRole('button', { name: '23 more Show them all' }));
    const fewer = screen.getByRole('button', { name: 'Show fewer' });
    act(() => fewer.focus());
    const deep = shift();
    expect(deep).toBeLessThan(-1000);
    fireEvent.click(fewer);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '23 more Show them all' }));
    expect(shift()).toBeGreaterThan(deep);
    expect(shift()).toBeGreaterThan(-600);
  });

  it('tells the app when the card in focus goes away while focus is elsewhere', () => {
    const onFocusChange = vi.fn();
    const nodes = [node('a', 0), node('b', 1)];
    const { container, rerender } = render(<NodeMap nodes={nodes} onFocusChange={onFocusChange} />);
    act(() => screen.getByRole('button', { name: 'b' }).focus());
    act(() => screen.getByRole('button', { name: 'b' }).blur());
    expect(onFocusChange).toHaveBeenLastCalledWith('b');
    rerender(<NodeMap nodes={[node('a', 0)]} onFocusChange={onFocusChange} />);
    expect(onFocusChange).toHaveBeenLastCalledWith(null);
    expect(container.querySelector('[data-on]')).toBeNull();
    const held = vi.fn();
    const controlled = render(<NodeMap nodes={nodes} focused="b" onFocusChange={held} />);
    controlled.rerender(<NodeMap nodes={[node('a', 0)]} focused="b" onFocusChange={held} />);
    controlled.rerender(<NodeMap nodes={[node('a', 0)]} focused="b" onFocusChange={held} />);
    expect(held.mock.calls).toEqual([[null]]);
    controlled.rerender(<NodeMap nodes={nodes} focused="b" onFocusChange={held} />);
    controlled.rerender(<NodeMap nodes={[node('a', 0)]} focused="b" onFocusChange={held} />);
    expect(held.mock.calls).toEqual([[null], [null]]);
  });

  it('tells the app again when the same card goes away a second time', () => {
    const nodes = [node('a', 0), node('b', 1)];
    const onFocusChange = vi.fn();
    const { container, rerender } = render(<NodeMap nodes={nodes} onFocusChange={onFocusChange} />);
    for (const round of [1, 2]) {
      rerender(<NodeMap nodes={nodes} onFocusChange={onFocusChange} />);
      act(() => screen.getByRole('button', { name: 'b' }).focus());
      act(() => screen.getByRole('button', { name: 'b' }).blur());
      expect(onFocusChange).toHaveBeenLastCalledWith('b');
      rerender(<NodeMap nodes={[node('a', 0)]} onFocusChange={onFocusChange} />);
      expect(onFocusChange).toHaveBeenLastCalledWith(null);
      expect(onFocusChange.mock.calls.filter(([id]) => id === null)).toHaveLength(round);
      expect(container.querySelector('[data-on]')).toBeNull();
    }
    const held = vi.fn();
    const Host = ({ shown }: { shown: boolean }) => {
      const [focused, setFocused] = useState<string | null>(null);
      return (
        <NodeMap
          nodes={shown ? nodes : [node('a', 0)]}
          focused={focused}
          onFocusChange={(id) => {
            held(id);
            setFocused(id);
          }}
        />
      );
    };
    const controlled = render(<Host shown />);
    for (const round of [1, 2]) {
      controlled.rerender(<Host shown />);
      act(() => within(controlled.container).getByRole('button', { name: 'b' }).focus());
      act(() => within(controlled.container).getByRole('button', { name: 'b' }).blur());
      expect(held).toHaveBeenLastCalledWith('b');
      controlled.rerender(<Host shown={false} />);
      expect(held).toHaveBeenLastCalledWith(null);
      expect(held.mock.calls.filter(([id]) => id === null)).toHaveLength(round);
      expect(controlled.container.querySelector('[data-on]')).toBeNull();
    }
  });

  it('keeps the line under the map out of reach, and treats a click on the card in focus as a click', () => {
    measured(704);
    const terms = GRID.map((each) => ({ ...each, about: 'A [term](# "tip")' }));
    const { container } = render(<NodeMap nodes={terms} focused="n0-0" />);
    expect(container.querySelector('[data-slot="node-map-status"]')!.hasAttribute('inert')).toBe(true);
    const far = screen.getByRole('button', { name: /^n5-3/ });
    const before = sceneOf(container).style.transform;
    fireEvent.pointerDown(far);
    act(() => far.focus());
    expect(sceneOf(container).style.transform).toBe(before);
    fireEvent.pointerDown(far);
    fireEvent.click(far);
    act(() => far.blur());
    act(() => far.focus());
    expect(sceneOf(container).style.transform).not.toBe(before);
  });
});
