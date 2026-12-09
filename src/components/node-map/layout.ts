export interface MapNode {
  id: string;
  title: string;
  detail?: string;
  about?: string;
  column: number;
  row?: number;
  kind?: string;
  outside?: boolean;
  changed?: boolean;
  current?: boolean;
}

export interface MapEdge {
  from: string;
  to: string;
  weight?: number;
}

export interface MapColumn {
  id?: string;
  title?: string;
  framed?: boolean;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MapCard extends Rect {
  id: string;
  node?: MapNode;
  stack?: { key: string; hidden: string[] };
}

export interface MapLine {
  id: string;
  from: string;
  to: string;
  weight: number;
  path: string;
}

export interface MapColumnTitle {
  x: number;
  width: number;
  title: string;
}

export interface MapFrame extends Rect {
  id: string;
}

export interface MapLayout {
  width: number;
  height: number;
  cards: MapCard[];
  lines: MapLine[];
  titles: MapColumnTitle[];
  frames: MapFrame[];
}

export const CARD = { width: 220, height: 56 };
const GAP = 12;
const BETWEEN = 72;
const TITLED = 34;
const PAD = 16;
const BOW = 36;
const FRAME = 8;

export const stackOf = (key: string): string => `stack:${key}`;

const columnX = (index: number): number => PAD + index * (CARD.width + BETWEEN);

export function pathBetween(from: Rect, to: Rect): string {
  const y0 = from.y + from.height / 2;
  const y1 = to.y + to.height / 2;
  const forward = to.x >= from.x + from.width;
  const back = to.x + to.width <= from.x;
  if (!forward && !back) {
    const x = Math.max(from.x + from.width, to.x + to.width);
    return `M ${from.x + from.width} ${y0} C ${x + BOW} ${y0}, ${x + BOW} ${y1}, ${to.x + to.width} ${y1}`;
  }
  const x0 = forward ? from.x + from.width : from.x;
  const x1 = forward ? to.x : to.x + to.width;
  const bend = Math.max(24, Math.abs(x1 - x0) / 2) * (forward ? 1 : -1);
  return `M ${x0} ${y0} C ${x0 + bend} ${y0}, ${x1 - bend} ${y1}, ${x1} ${y1}`;
}

interface Slot {
  card: Omit<MapCard, keyof Rect>;
  row: number;
}

function slotsOf(column: MapNode[], key: string, opened: ReadonlySet<string>, fold: number): Slot[] {
  const rowed = column.some((node) => node.row !== undefined);
  if (rowed) return column.map((node, at) => ({ card: { id: node.id, node }, row: node.row ?? at }));
  const shown = column.length > fold && !opened.has(key) ? Math.max(1, fold - 2) : column.length;
  const slots: Slot[] = column.slice(0, shown).map((node, row) => ({ card: { id: node.id, node }, row }));
  if (shown < column.length)
    slots.push({
      card: { id: stackOf(key), stack: { key, hidden: column.slice(shown).map((node) => node.id) } },
      row: shown,
    });
  return slots;
}

function linesOf(edges: MapEdge[], owner: ReadonlyMap<string, string>, rects: ReadonlyMap<string, Rect>) {
  const merged = new Map<string, { from: string; to: string; weight: number }>();
  for (const edge of edges) {
    const from = owner.get(edge.from) ?? edge.from;
    const to = owner.get(edge.to) ?? edge.to;
    if (from === to || !rects.has(from) || !rects.has(to)) continue;
    const id = `${from}->${to}`;
    merged.set(id, { from, to, weight: (merged.get(id)?.weight ?? 0) + (edge.weight ?? 1) });
  }
  return [...merged].map(([id, line]) => ({
    id,
    ...line,
    path: pathBetween(rects.get(line.from)!, rects.get(line.to)!),
  }));
}

export function layoutOf(
  nodes: MapNode[],
  edges: MapEdge[],
  columns: MapColumn[],
  opened: ReadonlySet<string>,
  fold: number,
): MapLayout {
  const count = Math.max(columns.length, ...nodes.map((node) => node.column + 1), 1);
  const keyOf = (index: number) => columns[index]?.id ?? String(index);
  const top = columns.some((column) => column.title) ? TITLED : PAD;
  const grouped: MapNode[][] = Array.from({ length: count }, () => []);
  for (const node of nodes) grouped[Math.max(0, node.column)]!.push(node);
  const cards: MapCard[] = [];
  const owner = new Map<string, string>();
  const frames: MapFrame[] = [];
  grouped.forEach((column, index) => {
    const slots = slotsOf(column, keyOf(index), opened, fold);
    for (const { card, row } of slots) {
      cards.push({ ...card, x: columnX(index), y: top + row * (CARD.height + GAP), ...CARD });
      for (const hidden of card.stack?.hidden ?? []) owner.set(hidden, card.id);
    }
    if (columns[index]?.framed) {
      const rows = Math.max(1, ...slots.map((slot) => slot.row + 1));
      frames.push({
        id: keyOf(index),
        x: columnX(index) - FRAME,
        y: top - FRAME,
        width: CARD.width + FRAME * 2,
        height: rows * (CARD.height + GAP) - GAP + FRAME * 2,
      });
    }
  });
  const rects = new Map<string, Rect>([...cards, ...frames].map((rect) => [rect.id, rect]));
  const bottom = Math.max(top + CARD.height, ...[...cards, ...frames].map((rect) => rect.y + rect.height));
  return {
    width: columnX(count) - BETWEEN + PAD,
    height: bottom + PAD,
    cards,
    lines: linesOf(edges, owner, rects),
    titles: columns.flatMap((column, index) =>
      column.title ? [{ x: columnX(index), width: CARD.width, title: column.title }] : [],
    ),
    frames,
  };
}

export function nearOf(lines: MapLine[], on: string | undefined): ReadonlySet<string> | null {
  if (on === undefined) return null;
  const near = new Set([on]);
  for (const line of lines) {
    if (line.from === on) near.add(line.to);
    if (line.to === on) near.add(line.from);
  }
  return near.size > 1 ? near : null;
}

export const strokeOf = (weight: number): number => 1.25 + Math.min(1.5, Math.log2(1 + weight) / 4);
