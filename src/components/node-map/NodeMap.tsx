import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MinusMark, PlusMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { placed } from '../../primitives/placed.ts';
import { useWheelZoom, type ZoomAnchor } from '../../primitives/useWheelZoom.ts';
import { useWidth } from '../../primitives/useWidth.ts';
import { useWords } from '../../primitives/words.tsx';
import { Markdown } from '../markdown/index.ts';
import {
  layoutOf,
  nearOf,
  strokeOf,
  type MapCard,
  type MapColumn,
  type MapEdge,
  type MapLayout,
  type MapNode,
  type Rect,
} from './layout.ts';
import { MapList } from './list.tsx';
import {
  fitWidth,
  nextCard,
  openedToRead,
  revealIn,
  zoomView,
  type Direction,
  type Size,
  type View,
} from './view.ts';

export interface NodeMapWords {
  label: string;
  hint: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  more: (count: number) => string;
  showAll: string;
  changed: string;
  loading: string;
  empty: string;
  tooBig: (count: number) => string;
  leadsTo: string;
  comesFrom: string;
}

export const NODE_MAP_WORDS: NodeMapWords = {
  label: 'Map',
  hint: 'Arrow keys move between the cards, and Enter opens one. Drag to move the map, + and − zoom, and 0 fits it.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit',
  more: (count) => `${count} more`,
  showAll: 'Show them all',
  changed: 'Changed',
  loading: 'Loading the map…',
  empty: 'Nothing to map yet.',
  tooBig: (count) => `${count} cards are too many to draw, so they are listed.`,
  leadsTo: 'Leads to',
  comesFrom: 'Comes from',
};

export interface NodeMapProps {
  nodes: MapNode[];
  edges?: MapEdge[];
  columns?: MapColumn[];
  layout?: 'map' | 'list';
  lines?: 'all' | 'near';
  focused?: string;
  onFocusChange?: (id: string | undefined) => void;
  opened?: string[];
  onOpenedChange?: (opened: string[]) => void;
  fold?: number;
  most?: number;
  loading?: boolean;
  onOpen?: (id: string) => void;
  words?: Partial<NodeMapWords>;
}

const BOUNDS = { min: 220, max: 520 };
const STILL = 4;
const FOLD = 9;
const MOST = 400;
const DOTS = 24;

const ARROWS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

const px = (value: number): string => `${value}px`;

const box = (rect: Rect) => ({
  left: px(rect.x),
  top: px(rect.y),
  width: px(rect.width),
  height: px(rect.height),
});

interface Held {
  shape: string;
  view: View;
  glide: boolean;
}

interface Drag {
  pointer: number;
  x: number;
  y: number;
  origin: View;
  moved: boolean;
}

interface CanvasProps {
  drawn: MapLayout;
  lines: 'all' | 'near';
  focused?: string;
  onFocusChange?: (id: string | undefined) => void;
  onOpen?: (id: string) => void;
  onStack: (key: string, first: string | undefined) => void;
  want: { current: string | undefined };
  said: NodeMapWords;
}

function Status({ card, said }: { card: MapCard | undefined; said: NodeMapWords }) {
  const node = card?.node;
  return (
    <div data-slot="node-map-status" role="status">
      {node ? (
        <>
          <span data-slot="node-map-status-title">{node.title}</span>
          {node.about ? ' · ' : node.detail ? ` · ${node.detail}` : ''}
          {node.about && (
            <span data-slot="node-map-status-about">
              <Markdown text={node.about} profile="safe" />
            </span>
          )}
        </>
      ) : card?.stack ? (
        `${said.more(card.stack.hidden.length)} · ${said.showAll}`
      ) : (
        said.hint
      )}
    </div>
  );
}

function Canvas({ drawn, lines, focused, onFocusChange, onOpen, onStack, want, said }: CanvasProps) {
  const area = useRef<HTMLDivElement | null>(null);
  const measured = useWidth(area);
  const width = measured !== null && measured > 0 ? Math.floor(measured / 16) * 16 : null;
  const shape = useMemo(
    () => `${drawn.width}x${drawn.height}:${drawn.cards.map((card) => card.id).join('\n')}`,
    [drawn],
  );
  const rects = useMemo(() => new Map<string, Rect>(drawn.cards.map((card) => [card.id, card])), [drawn]);
  const [held, setHeld] = useState<Held | null>(null);
  const [dragging, setDragging] = useState(false);
  const [here, setHere] = useState<string>();
  const [pointed, setPointed] = useState<string>();
  const drag = useRef<Drag | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const opening = width === null ? null : openedToRead(drawn, width, BOUNDS);
  const size: Size = opening?.size ?? {
    width: drawn.width,
    height: Math.max(BOUNDS.min, Math.min(BOUNDS.max, drawn.height)),
  };
  const fitted = width === null ? null : fitWidth(drawn, size);
  const kept = held?.shape === shape ? held : null;
  const view: View = kept?.view ?? opening?.view ?? { x: 0, y: 0, scale: 1 };
  const focus = focused ?? here;
  const on = pointed ?? focus;
  const [seen, setSeen] = useState(focus);
  const set = (next: View, glide: boolean) => setHeld({ shape, view: next, glide });

  if (seen !== focus) {
    setSeen(focus);
    const rect = focus === undefined ? undefined : rects.get(focus);
    if (rect !== undefined && width !== null) {
      const revealed = revealIn(view, rect, size);
      if (revealed !== view) set(revealed, true);
    }
  }

  const choose = (id: string | undefined) => {
    setHere(id);
    onFocusChange?.(id);
  };
  const zoom = (factor: number, anchor?: ZoomAnchor, glide = true) =>
    set(
      zoomView(view, factor, anchor ?? { x: size.width / 2, y: size.height / 2 }, fitted?.scale ?? 1),
      glide,
    );
  const fit = () => set(fitted ?? { x: 0, y: 0, scale: 1 }, true);
  useWheelZoom(area, (factor, anchor) => zoom(factor, anchor, false));

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current !== null) return;
    drag.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      origin: view,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (current === null || current.pointer !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.moved && Math.hypot(dx, dy) < STILL) return;
    current.moved = true;
    setDragging(true);
    set({ ...current.origin, x: current.origin.x + dx, y: current.origin.y + dy }, false);
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (current === null || current.pointer !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (!current.moved) choose(undefined);
  };
  const viewKey = (event: KeyboardEvent<HTMLButtonElement>): boolean => {
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(0.8);
    else if (event.key === '0') fit();
    else if (event.key === 'Escape' && focus !== undefined) choose(undefined);
    else return false;
    event.preventDefault();
    return true;
  };
  const move = (event: KeyboardEvent<HTMLButtonElement>, from: string) => {
    if (viewKey(event)) return;
    const direction = ARROWS[event.key];
    if (direction === undefined) return;
    event.preventDefault();
    const next = nextCard(rects, from, direction);
    if (next !== null) buttons.current.get(next)?.focus({ preventScroll: true });
  };
  const keep = (card: MapCard) => (element: HTMLButtonElement | null) => {
    placed(box(card))(element);
    if (element === null) {
      buttons.current.delete(card.id);
      return;
    }
    buttons.current.set(card.id, element);
    if (want.current === card.id) {
      want.current = undefined;
      element.focus({ preventScroll: true });
    }
  };
  const near = nearOf(drawn.lines, on);
  const pointing = (id: string) => ({
    onFocus: () => choose(id),
    onPointerEnter: () => setPointed(id),
    onPointerLeave: () => setPointed((was) => (was === id ? undefined : was)),
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => event.stopPropagation(),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => move(event, id),
  });
  const glide = kept?.glide ?? false;

  return (
    <>
      <div data-slot="node-map-view">
        <div
          ref={(element) => {
            area.current = element;
            placed({
              height: px(size.height),
              'background-size': `${px(DOTS * view.scale)} ${px(DOTS * view.scale)}`,
              'background-position': `${px(view.x)} ${px(view.y)}`,
            })(element);
          }}
          data-slot="node-map-canvas"
          data-dragging={dragging || undefined}
          data-glide={glide || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <div
            ref={placed({
              width: px(drawn.width),
              height: px(drawn.height),
              transform: `translate(${px(view.x)}, ${px(view.y)}) scale(${view.scale})`,
            })}
            data-slot="node-map-scene"
          >
            <svg
              data-slot="node-map-lines"
              aria-hidden="true"
              focusable="false"
              width={drawn.width}
              height={drawn.height}
              viewBox={`0 0 ${drawn.width} ${drawn.height}`}
            >
              {drawn.lines.map((line) => {
                const mine = on !== undefined && (line.from === on || line.to === on);
                if (!mine && lines === 'near') return null;
                return (
                  <path
                    key={line.id}
                    data-slot="node-map-line"
                    data-near={mine || undefined}
                    d={line.path}
                    strokeWidth={mine ? strokeOf(line.weight) : 1}
                  />
                );
              })}
            </svg>
            {drawn.titles.map((title) => (
              <span
                key={title.x}
                ref={placed({ left: px(title.x), width: px(title.width) })}
                data-slot="node-map-column"
              >
                {title.title}
              </span>
            ))}
            {drawn.frames.map((frame) => (
              <span key={frame.id} ref={placed(box(frame))} data-slot="node-map-frame" aria-hidden="true" />
            ))}
            {drawn.cards.map((card) =>
              card.node ? (
                <button
                  key={card.id}
                  ref={keep(card)}
                  type="button"
                  data-slot="node-map-card"
                  data-kind={card.node.kind}
                  data-outside={card.node.outside || undefined}
                  data-apart={(near !== null && !near.has(card.id)) || undefined}
                  data-on={card.id === on || undefined}
                  aria-current={card.node.current || undefined}
                  onClick={() => onOpen?.(card.id)}
                  {...pointing(card.id)}
                >
                  <span data-slot="node-map-card-title">{card.node.title}</span>
                  {card.node.detail && ' '}
                  {card.node.detail && <span data-slot="node-map-card-detail">{card.node.detail}</span>}
                  {card.node.changed && ' '}
                  {card.node.changed && (
                    <span data-slot="node-map-card-changed" role="img" aria-label={said.changed} />
                  )}
                </button>
              ) : (
                <button
                  key={card.id}
                  ref={keep(card)}
                  type="button"
                  data-slot="node-map-stack"
                  data-apart={(near !== null && !near.has(card.id)) || undefined}
                  data-on={card.id === on || undefined}
                  onClick={() => onStack(card.stack!.key, card.stack!.hidden[0])}
                  {...pointing(card.id)}
                >
                  <span data-slot="node-map-card-title">{said.more(card.stack!.hidden.length)}</span>{' '}
                  <span data-slot="node-map-card-detail">{said.showAll}</span>
                </button>
              ),
            )}
          </div>
        </div>
        <div data-slot="node-map-tools">
          <OrielButton
            slot="node-map-zoom-out"
            look="quiet"
            aria-label={said.zoomOut}
            onClick={() => zoom(0.8)}
          >
            <MinusMark />
          </OrielButton>
          <OrielButton
            slot="node-map-zoom-in"
            look="quiet"
            aria-label={said.zoomIn}
            onClick={() => zoom(1.25)}
          >
            <PlusMark />
          </OrielButton>
          <OrielButton slot="node-map-fit" look="quiet" onClick={fit}>
            {said.fit}
          </OrielButton>
        </div>
      </div>
      <Status card={drawn.cards.find((card) => card.id === on)} said={said} />
    </>
  );
}

export function NodeMap({
  nodes,
  edges = [],
  columns = [],
  layout = 'map',
  lines = 'all',
  focused,
  onFocusChange,
  opened,
  onOpenedChange,
  fold = FOLD,
  most = MOST,
  loading = false,
  onOpen,
  words,
}: NodeMapProps) {
  const said = useWords('NodeMap', NODE_MAP_WORDS, words);
  const [openedHere, setOpenedHere] = useState<string[]>([]);
  const want = useRef<string | undefined>(undefined);
  const open = opened ?? openedHere;
  const tooBig = nodes.length > most;
  const listed = layout === 'list' || tooBig;
  const drawn = useMemo(
    () => (loading || listed ? null : layoutOf(nodes, edges, columns, new Set(open), fold)),
    [loading, listed, nodes, edges, columns, open, fold],
  );
  const state = loading ? 'loading' : nodes.length === 0 ? 'empty' : tooBig ? 'too-big' : 'ready';
  return (
    <div
      data-slot="node-map"
      data-state={state}
      data-layout={listed ? 'list' : 'map'}
      role="group"
      aria-label={said.label}
      aria-busy={loading || undefined}
      aria-keyshortcuts={listed || state !== 'ready' ? undefined : '+ - 0 Escape'}
    >
      {state === 'loading' ? (
        <p data-slot="node-map-note">{said.loading}</p>
      ) : state === 'empty' ? (
        <p data-slot="node-map-note">{said.empty}</p>
      ) : listed || drawn === null ? (
        <>
          {tooBig && <p data-slot="node-map-note">{said.tooBig(nodes.length)}</p>}
          <MapList nodes={nodes} edges={edges} columns={columns} onOpen={onOpen} said={said} />
        </>
      ) : (
        <Canvas
          drawn={drawn}
          lines={lines}
          focused={focused}
          onFocusChange={onFocusChange}
          onOpen={onOpen}
          want={want}
          onStack={(key, first) => {
            want.current = first;
            const next = [...open, key];
            setOpenedHere(next);
            onOpenedChange?.(next);
          }}
          said={said}
        />
      )}
    </div>
  );
}
