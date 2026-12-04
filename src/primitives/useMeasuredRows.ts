import { useEffect, useState, type RefObject } from 'react';

export interface MeasuredRows {
  tops: number[];
  bottoms: number[];
  height: number;
}

const same = (a: MeasuredRows | null, b: MeasuredRows): boolean =>
  a !== null &&
  a.height === b.height &&
  a.tops.length === b.tops.length &&
  a.tops.every((top, at) => top === b.tops[at] && a.bottoms[at] === b.bottoms[at]);

export function useMeasuredRows(
  ref: RefObject<HTMLElement | null>,
  selector: string,
  rowsKey: string,
): MeasuredRows | null {
  const [rows, setRows] = useState<MeasuredRows | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || rowsKey === '' || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const box = element.getBoundingClientRect();
      if (box.height === 0) return;
      const found = [...element.querySelectorAll(selector)].map((row) => row.getBoundingClientRect());
      const next = {
        tops: found.map((row) => row.top - box.top),
        bottoms: found.map((row) => row.bottom - box.top),
        height: box.height,
      };
      setRows((before) => (same(before, next) ? before : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const row of element.querySelectorAll(selector)) observer.observe(row);
    return () => observer.disconnect();
  }, [ref, selector, rowsKey]);
  return rows;
}
