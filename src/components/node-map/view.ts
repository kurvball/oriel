import type { Rect } from './layout.ts';

export interface Point {
  x: number;
  y: number;
}

export interface View {
  x: number;
  y: number;
  scale: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Bounds {
  min: number;
  max: number;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

const MIN_SCALE = 0.3;
const MAX_SCALE = 2;
const FIT_MAX_SCALE = 1.15;
export const READABLE = 0.85;

const paddingOf = (width: number): number => (width < 720 ? 16 : 28);

const scaleFor = (available: number, extent: number, padding: number): number =>
  Math.max(0.01, (available - padding * 2) / Math.max(1, extent));

const centre = (rect: Rect): Point => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });

export function nextCard(
  rects: ReadonlyMap<string, Rect>,
  from: string,
  direction: Direction,
): string | null {
  const start = rects.get(from);
  if (start === undefined) return null;
  const sideways = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const origin = centre(start);
  let best: { id: string; score: number } | null = null;
  for (const [id, rect] of rects) {
    if (id === from) continue;
    const point = centre(rect);
    const along = sign * (sideways ? point.x - origin.x : point.y - origin.y);
    const across = Math.abs(sideways ? point.y - origin.y : point.x - origin.x);
    if (along < 1) continue;
    const score = along + across * 2;
    if (best === null || score < best.score) best = { id, score };
  }
  return best?.id ?? null;
}

export function fitView(layout: Size, viewport: Size): View {
  const padding = paddingOf(viewport.width);
  const scale = Math.min(
    FIT_MAX_SCALE,
    scaleFor(viewport.width, layout.width, padding),
    scaleFor(viewport.height, layout.height, padding),
  );
  return {
    scale,
    x: (viewport.width - layout.width * scale) / 2,
    y: (viewport.height - layout.height * scale) / 2,
  };
}

export function fitWidth(layout: Size, viewport: Size): View {
  const padding = paddingOf(viewport.width);
  const scale = Math.min(FIT_MAX_SCALE, scaleFor(viewport.width, layout.width, padding));
  return { scale, x: (viewport.width - layout.width * scale) / 2, y: padding };
}

export function canvasHeight(layout: Size, width: number, bounds: Bounds): number {
  const padding = paddingOf(width);
  const { scale } = fitWidth(layout, { width, height: 0 });
  const wanted = Math.ceil(layout.height * scale + padding * 2);
  return Math.max(bounds.min, Math.min(bounds.max, wanted));
}

export function openedToRead(layout: Size, width: number, bounds: Bounds): { size: Size; view: View } {
  const size = { width, height: canvasHeight(layout, width, bounds) };
  const fitted = fitView(layout, size);
  if (fitted.scale >= READABLE) return { size, view: fitted };
  const padding = fitted.y;
  const height = Math.max(
    bounds.min,
    Math.min(bounds.max, Math.ceil(layout.height * READABLE + padding * 2)),
  );
  return { size: { width, height }, view: { scale: READABLE, x: padding, y: padding } };
}

export function openedToFit(layout: Size, width: number, bounds: Bounds): { size: Size; view: View } {
  const size = { width, height: canvasHeight(layout, width, bounds) };
  return { size, view: fitView(layout, size) };
}

export function nearestCard(rects: ReadonlyMap<string, Rect>, near: Rect | undefined): string | undefined {
  if (near === undefined) return undefined;
  const origin = centre(near);
  let best: { id: string; distance: number } | undefined;
  for (const [id, rect] of rects) {
    const point = centre(rect);
    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
    if (best === undefined || distance < best.distance) best = { id, distance };
  }
  return best?.id;
}

export function zoomView(view: View, factor: number, anchor: Point, fitted = view.scale): View {
  const floor = Math.min(MIN_SCALE, fitted, view.scale);
  const scale = Math.max(floor, Math.min(MAX_SCALE, view.scale * factor));
  const ratio = scale / view.scale;
  return {
    scale,
    x: anchor.x - (anchor.x - view.x) * ratio,
    y: anchor.y - (anchor.y - view.y) * ratio,
  };
}

export function revealIn(view: View, rect: Rect, size: Size): View {
  const left = rect.x * view.scale + view.x;
  const top = rect.y * view.scale + view.y;
  const inside =
    left >= 0 &&
    top >= 0 &&
    left + rect.width * view.scale <= size.width &&
    top + rect.height * view.scale <= size.height;
  if (inside) return view;
  const middle = centre(rect);
  return {
    scale: view.scale,
    x: size.width / 2 - middle.x * view.scale,
    y: size.height / 2 - middle.y * view.scale,
  };
}
