import { useCallback, useEffect, useState, type RefObject } from 'react';

export interface Selected {
  text: string;
  rect: { top: number; left: number; width: number; height: number };
  range?: Range;
}

export interface Selection {
  selected: Selected | null;
  clear: () => void;
}

export interface SelectionOptions {
  keep?: RefObject<HTMLElement | null>;
}

const inside = (element: HTMLElement | null | undefined, node: Node | null): boolean =>
  Boolean(element && node && element.contains(node));

function selectedIn(element: HTMLElement | null): Selected | null {
  const selection = globalThis.getSelection?.();
  if (!element || !selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.commonAncestorContainer)) return null;
  const text = selection.toString().trim();
  if (text === '') return null;
  const box = range.getBoundingClientRect();
  return {
    text,
    rect: { top: box.top, left: box.left, width: box.width, height: box.height },
    range: range.cloneRange(),
  };
}

export function useSelection(ref: RefObject<HTMLElement | null>, options: SelectionOptions = {}): Selection {
  const { keep } = options;
  const [selected, setSelected] = useState<Selected | null>(null);
  useEffect(() => {
    const document = ref.current?.ownerDocument;
    if (!document) return undefined;
    let pressed = false;
    const read = () => {
      const kept = keep?.current;
      const anchor = globalThis.getSelection?.()?.anchorNode ?? null;
      if (inside(kept, document.activeElement) || inside(kept, anchor)) return;
      setSelected(selectedIn(ref.current));
    };
    const changed = () => {
      if (!pressed) read();
    };
    const down = (event: PointerEvent) => {
      pressed = !inside(keep?.current, event.target as Node | null);
    };
    const up = () => {
      if (!pressed) return;
      pressed = false;
      read();
    };
    const view = document.defaultView;
    document.addEventListener('selectionchange', changed);
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    view?.addEventListener('blur', up);
    return () => {
      document.removeEventListener('selectionchange', changed);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      view?.removeEventListener('blur', up);
    };
  }, [ref, keep]);
  const clear = useCallback(() => {
    globalThis.getSelection?.()?.removeAllRanges();
    setSelected(null);
  }, []);
  return { selected, clear };
}
