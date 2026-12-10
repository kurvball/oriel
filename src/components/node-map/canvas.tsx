import {
  memo,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { MinusMark, PlusMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { placed } from '../../primitives/placed.ts';
import { useTold } from '../../primitives/useTold.ts';
import { useWheelZoom, type ZoomAnchor } from '../../primitives/useWheelZoom.ts';
import { useWidth } from '../../primitives/useWidth.ts';
import { Markdown } from '../markdown/index.ts';
import {
  cardOf,
  nearOf,
  strokeOf,
  type ColumnKey,
  type MapCard,
  type MapLayout,
  type MapLinks,
  type MapName,
  type Rect,
} from './layout.ts';
import {
  fitWidth,
  nearestCard,
  nextCard,
  openedToFit,
  openedToRead,
  revealIn,
  zoomView,
  type Direction,
  type Size,
  type View,
} from './view.ts';

export interface CanvasWords {
  hint: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  more: (count: number) => string;
  showAll: string;
  fewer: string;
  changed: string;
  leadsTo: string;
  comesFrom: string;
  between: string;
  separator: string;
}

export interface CanvasProps {
  drawn: MapLayout;
  names: ReadonlyMap<string, MapName>;
  links: ReadonlyMap<string, MapLinks>;
  lines: 'all' | 'near';
  start: 'readable' | 'fit';
  hint: string;
  focused?: string | null;
  onFocusChange?: (id: string | null) => void;
  onOpen?: (id: string) => void;
  onStack: (key: ColumnKey, open: boolean) => void;
  said: CanvasWords;
}

const BOUNDS = { min: 220, max: 520 };
const STILL = 4;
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

function Status({ card, said }: { card: MapCard | undefined; said: CanvasWords }) {
  const node = card?.node;
  return (
    <div data-slot="node-map-status" aria-hidden="true" inert>
      {node ? (
        <>
          <span data-slot="node-map-status-title">{node.title}</span>
          {(node.about || node.detail) && said.between}
          {node.about ? (
            <span data-slot="node-map-status-about">
              <Markdown text={node.about} profile="safe" />
            </span>
          ) : (
            node.detail
          )}
        </>
      ) : card?.stack?.opened ? (
        said.fewer
      ) : card?.stack ? (
        `${said.more(card.stack.hidden.length)}${said.between}${said.showAll}`
      ) : (
        said.hint
      )}
    </div>
  );
}

const Descriptions = memo(function Descriptions({
  cards,
  ids,
  names,
  links,
  said,
}: {
  cards: MapCard[];
  ids: ReadonlyMap<string, string>;
  names: ReadonlyMap<string, MapName>;
  links: ReadonlyMap<string, MapLinks>;
  said: CanvasWords;
}) {
  const titles = (list: string[]) => list.map((id) => names.get(id)!.title).join(said.separator);
  return (
    <div data-slot="node-map-descriptions" hidden>
      {cards.flatMap((card) => {
        const node = card.node;
        const id = ids.get(card.id);
        if (!node || id === undefined) return [];
        const to = links.get(node.id)?.to ?? [];
        const from = links.get(node.id)?.from ?? [];
        return [
          <div key={card.id} id={id} data-slot="node-map-description">
            {node.about && <Markdown text={node.about} profile="safe" />}
            {node.about && to.length > 0 && ' '}
            {to.length > 0 && <p>{`${said.leadsTo} ${titles(to)}`}</p>}
            {(node.about || to.length > 0) && from.length > 0 && ' '}
            {from.length > 0 && <p>{`${said.comesFrom} ${titles(from)}`}</p>}
          </div>,
        ];
      })}
    </div>
  );
});

export function Canvas({
  drawn,
  names,
  links,
  lines,
  start,
  hint,
  focused,
  onFocusChange,
  onOpen,
  onStack,
  said,
}: CanvasProps) {
  const uid = useId();
  const area = useRef<HTMLDivElement | null>(null);
  const measured = useWidth(area);
  const width = measured !== null && measured > 0 ? Math.floor(measured / 16) * 16 : null;
  const cards = useMemo(() => new Map<string, MapCard>(drawn.cards.map((card) => [card.id, card])), [drawn]);
  const described = useMemo(() => {
    const ids = new Map<string, string>();
    drawn.cards.forEach((card, at) => {
      if (card.node && (card.node.about || links.has(card.node.id))) ids.set(card.id, `${uid}-${at}`);
    });
    return ids;
  }, [drawn, links, uid]);
  const [held, setHeld] = useState<Held | null>(null);
  const [dragging, setDragging] = useState(false);
  const [here, setHere] = useState<string>();
  const [lit, setLit] = useState(false);
  const [pointed, setPointed] = useState<string>();
  const [lead, setLead] = useState<'key' | 'pointer'>('key');
  const [shown, setShown] = useState<string | null | undefined>();
  const [pending, setPending] = useState<string>();
  const drag = useRef<Drag | null>(null);
  const pressed = useRef<string | undefined>(undefined);
  const [last, setLast] = useState<Rect>();
  const [inside, setInside] = useState(false);
  const [seen, setSeen] = useState(drawn);
  const [folding, setFolding] = useState<string>();
  const [lost, setLost] = useState<string>();
  const [told, setTold] = useState<{ id: null }>();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const mine = useRef(new WeakSet<EventTarget>());
  const opening =
    width === null
      ? null
      : start === 'fit'
        ? openedToFit(drawn, width, BOUNDS)
        : openedToRead(drawn, width, BOUNDS);
  const size: Size = opening?.size ?? {
    width: drawn.width,
    height: Math.max(BOUNDS.min, Math.min(BOUNDS.max, drawn.height)),
  };
  const fitted = width === null ? null : fitWidth(drawn, size);

  if (held === null && opening !== null) setHeld({ view: opening.view, glide: false });
  const view: View = held?.view ?? opening?.view ?? { x: 0, y: 0, scale: 1 };
  const set = (next: View, glide: boolean) => setHeld({ view: next, glide });
  const reveal = (id: string | undefined) => {
    const rect = id === undefined ? undefined : cards.get(id);
    if (rect === undefined || width === null) return;
    const revealed = revealIn(view, rect, size);
    if (revealed !== view) set(revealed, true);
  };

  const controlled = focused !== undefined;
  let nearest: string | undefined;
  if (here !== undefined && !cards.has(here)) {
    nearest = nearestCard(cards, last);
    setHere(nearest);
    if (inside && nearest !== undefined) setPending(nearest);
  }
  const holding = controlled ? focused : shown;
  const gone = typeof holding === 'string' && !cards.has(cardOf(holding));
  if (gone && lost !== holding) {
    setLost(holding);
    if (!(inside && cardOf(holding) === here && nearest !== undefined)) {
      setLit(false);
      setShown(null);
      setTold({ id: null });
    }
  } else if (lost !== undefined && !(gone && lost === holding)) setLost(undefined);
  useTold(told, () => onFocusChange?.(null));
  if (pending !== undefined && !cards.has(pending)) setPending(undefined);
  if (seen !== drawn) {
    setSeen(drawn);
    setFolding(undefined);
    const kept = folding ?? (inside ? here : undefined);
    if (kept !== undefined && cards.has(kept)) reveal(kept);
  }
  if (controlled && width !== null && focused !== shown) {
    setShown(focused);
    reveal(focused === null ? undefined : cardOf(focused));
  }

  const settled = here !== undefined && cards.has(here) ? here : undefined;
  const asked = typeof focused === 'string' && cards.has(cardOf(focused)) ? cardOf(focused) : undefined;
  const focus = !controlled
    ? lit
      ? settled
      : undefined
    : (asked ?? (lit && settled !== undefined && !cards.get(settled)?.node ? settled : undefined));
  const on = lead === 'pointer' && pointed !== undefined && cards.has(pointed) ? pointed : focus;
  const stop = settled ?? focus ?? drawn.cards[0]?.id;

  const report = (id: string | undefined) => {
    const node = (id === undefined ? undefined : cards.get(id)?.node?.id) ?? null;
    setShown(node);
    onFocusChange?.(node);
  };
  const choose = (id: string, how: 'key' | 'pointer') => {
    setHere(id);
    setLit(true);
    setLast(cards.get(id));
    report(id);
    if (how === 'key') {
      setLead('key');
      reveal(id);
    }
  };
  const dim = () => {
    setLit(false);
    report(undefined);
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
    if (lead !== 'pointer') setLead('pointer');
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
    if (!current.moved) dim();
  };
  const viewKey = (event: KeyboardEvent<HTMLButtonElement>): boolean => {
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(0.8);
    else if (event.key === '0') fit();
    else if (event.key === 'Escape' && focus !== undefined) dim();
    else return false;
    event.preventDefault();
    return true;
  };
  const move = (event: KeyboardEvent<HTMLButtonElement>, from: string) => {
    if (viewKey(event)) return;
    const direction = ARROWS[event.key];
    if (direction === undefined) return;
    event.preventDefault();
    const next = nextCard(cards, from, direction);
    if (next !== null) buttons.current.get(next)?.focus({ preventScroll: true });
  };
  const keep = (card: MapCard) => (element: HTMLButtonElement | null) => {
    placed(box(card))(element);
    if (element === null) {
      buttons.current.delete(card.id);
      return;
    }
    buttons.current.set(card.id, element);
    mine.current.add(element);
    if (pending === card.id) {
      setPending(undefined);
      element.focus({ preventScroll: true });
    }
  };
  const near = nearOf(drawn.lines, on);
  const handlers = (id: string) => ({
    tabIndex: id === stop ? 0 : -1,
    onFocus: () => {
      const how = pressed.current === id ? 'pointer' : 'key';
      pressed.current = undefined;
      setInside(true);
      choose(id, how);
    },
    onBlur: (event: FocusEvent<HTMLButtonElement>) => {
      pressed.current = undefined;
      setInside(event.relatedTarget !== null && mine.current.has(event.relatedTarget));
    },
    onPointerEnter: () => setPointed(id),
    onPointerLeave: () => setPointed((was) => (was === id ? undefined : was)),
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      pressed.current = id;
      setLead('pointer');
    },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      pressed.current = undefined;
      move(event, id);
    },
  });
  const glide = held?.glide ?? false;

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
                const touches = on !== undefined && (line.from === on || line.to === on);
                if (!touches && lines === 'near') return null;
                return (
                  <path
                    key={line.id}
                    data-slot="node-map-line"
                    data-near={touches || undefined}
                    d={line.path}
                    strokeWidth={touches ? strokeOf(line.weight) : 1}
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
                  aria-describedby={described.get(card.id)}
                  onClick={() => {
                    pressed.current = undefined;
                    onOpen?.(card.node!.id);
                  }}
                  {...handlers(card.id)}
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
                  data-opened={card.stack!.opened || undefined}
                  data-apart={(near !== null && !near.has(card.id)) || undefined}
                  data-on={card.id === on || undefined}
                  onClick={() => {
                    pressed.current = undefined;
                    const stack = card.stack!;
                    if (stack.opened) setFolding(card.id);
                    else if (stack.hidden[0] !== undefined) setPending(cardOf(stack.hidden[0]));
                    onStack(stack.key, !stack.opened);
                  }}
                  {...handlers(card.id)}
                >
                  {card.stack!.opened ? (
                    <span data-slot="node-map-card-title">{said.fewer}</span>
                  ) : (
                    <>
                      <span data-slot="node-map-card-title">{said.more(card.stack!.hidden.length)}</span>{' '}
                      <span data-slot="node-map-card-detail">{said.showAll}</span>
                    </>
                  )}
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
      <Status card={on === undefined ? undefined : cards.get(on)} said={said} />
      <p id={hint} data-slot="node-map-hint" hidden>
        {said.hint}
      </p>
      <Descriptions cards={drawn.cards} ids={described} names={names} links={links} said={said} />
    </>
  );
}
