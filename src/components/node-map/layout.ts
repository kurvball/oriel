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
  stack?: { key: ColumnKey; hidden: string[]; opened?: boolean };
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

export interface MapName {
  title: string;
  node: boolean;
}

export interface MapLinks {
  to: string[];
  from: string[];
}

export type ColumnKey = string | number;

export const cardOf = (id: string): string => JSON.stringify(['node', id]);

export const stackOf = (key: ColumnKey): string => JSON.stringify(['stack', key]);

const frameOf = (key: ColumnKey): string => JSON.stringify(['frame', key]);

export function columnKeys(columns: MapColumn[], count: number): ColumnKey[] {
  const seen = new Set<string>();
  return Array.from({ length: count }, (_, index) => {
    const id = columns[index]?.id;
    if (!id || seen.has(id)) return index;
    seen.add(id);
    return id;
  });
}

const whole = (value: number | undefined): number | undefined =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : undefined;

const weightOf = (edge: MapEdge): number =>
  edge.weight !== undefined && Number.isFinite(edge.weight) && edge.weight > 0 ? edge.weight : 1;

export function cleanNodes(nodes: MapNode[]): MapNode[] {
  const seen = new Set<string>();
  const clean: MapNode[] = [];
  for (const node of nodes) {
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    clean.push({ ...node, column: whole(node.column) ?? 0, row: whole(node.row) });
  }
  return clean;
}

export function columnCount(nodes: MapNode[], columns: MapColumn[]): number {
  let count = Math.max(columns.length, 1);
  for (const node of nodes) count = Math.max(count, node.column + 1);
  return count;
}

export function linksOf(
  nodes: MapNode[],
  edges: MapEdge[],
  columns: MapColumn[],
): { names: Map<string, MapName>; links: Map<string, MapLinks> } {
  const names = new Map<string, MapName>();
  for (const column of columns)
    if (column.id && column.title) names.set(column.id, { title: column.title, node: false });
  for (const node of nodes) names.set(node.id, { title: node.title, node: true });
  const sets = new Map<string, { to: Set<string>; from: Set<string> }>();
  const entry = (id: string) => {
    const known = sets.get(id);
    if (known) return known;
    const made = { to: new Set<string>(), from: new Set<string>() };
    sets.set(id, made);
    return made;
  };
  for (const edge of [...edges].sort((a, b) => weightOf(b) - weightOf(a))) {
    if (edge.from === edge.to || !names.has(edge.from) || !names.has(edge.to)) continue;
    entry(edge.from).to.add(edge.to);
    entry(edge.to).from.add(edge.from);
  }
  const links = new Map<string, MapLinks>();
  for (const [id, set] of sets) links.set(id, { to: [...set.to], from: [...set.from] });
  return { names, links };
}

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

function slotsOf(column: MapNode[], key: ColumnKey, opened: ReadonlySet<ColumnKey>, fold: number): Slot[] {
  const rowed = column.some((node) => node.row !== undefined);
  if (rowed) return column.map((node, at) => ({ card: { id: cardOf(node.id), node }, row: node.row ?? at }));
  const folds = column.length > fold;
  const shown = folds && !opened.has(key) ? Math.max(1, fold - 2) : column.length;
  const slots: Slot[] = column
    .slice(0, shown)
    .map((node, row) => ({ card: { id: cardOf(node.id), node }, row }));
  if (folds)
    slots.push({
      card: {
        id: stackOf(key),
        stack: { key, hidden: column.slice(shown).map((node) => node.id), opened: shown === column.length },
      },
      row: shown,
    });
  return slots;
}

function linesOf(edges: MapEdge[], owner: ReadonlyMap<string, string>, rects: ReadonlyMap<string, Rect>) {
  const merged = new Map<string, { from: string; to: string; weight: number }>();
  const resolve = (id: string) => (rects.has(cardOf(id)) ? cardOf(id) : owner.get(id));
  for (const edge of edges) {
    const from = resolve(edge.from);
    const to = resolve(edge.to);
    if (from === undefined || to === undefined || from === to) continue;
    const id = JSON.stringify([from, to]);
    merged.set(id, { from, to, weight: (merged.get(id)?.weight ?? 0) + weightOf(edge) });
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
  opened: ReadonlySet<ColumnKey>,
  fold: number,
): MapLayout {
  const clean = cleanNodes(nodes);
  const count = columnCount(clean, columns);
  const keys = columnKeys(columns, count);
  const top = columns.some((column) => column.title) ? TITLED : PAD;
  const grouped: MapNode[][] = Array.from({ length: count }, () => []);
  for (const node of clean) grouped[node.column]!.push(node);
  const cards: MapCard[] = [];
  const owner = new Map<string, string>();
  const frames: MapFrame[] = [];
  grouped.forEach((column, index) => {
    const slots = slotsOf(column, keys[index]!, opened, fold);
    for (const { card, row } of slots) {
      cards.push({ ...card, x: columnX(index), y: top + row * (CARD.height + GAP), ...CARD });
      for (const hidden of card.stack?.hidden ?? []) owner.set(hidden, card.id);
    }
    if (columns[index]?.framed) {
      let rows = 1;
      for (const slot of slots) rows = Math.max(rows, slot.row + 1);
      const key = keys[index]!;
      const id = frameOf(key);
      if (typeof key === 'string') owner.set(key, id);
      frames.push({
        id,
        x: columnX(index) - FRAME,
        y: top - FRAME,
        width: CARD.width + FRAME * 2,
        height: rows * (CARD.height + GAP) - GAP + FRAME * 2,
      });
    }
  });
  const rects = new Map<string, Rect>([...frames, ...cards].map((rect) => [rect.id, rect]));
  let bottom = top + CARD.height;
  for (const rect of rects.values()) bottom = Math.max(bottom, rect.y + rect.height);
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
