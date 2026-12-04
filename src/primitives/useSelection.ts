import { useCallback, useEffect, useState, type RefObject } from 'react';

export interface Selected {
  text: string;
  rect: { top: number; left: number; width: number; height: number };
}

export interface Selection {
  selected: Selected | null;
  clear: () => void;
}

function selectedIn(element: HTMLElement | null): Selected | null {
  const selection = globalThis.getSelection?.();
  if (!element || !selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.commonAncestorContainer)) return null;
  const text = selection.toString().trim();
  if (text === '') return null;
  const box = range.getBoundingClientRect();
  return { text, rect: { top: box.top, left: box.left, width: box.width, height: box.height } };
}

export function useSelection(ref: RefObject<HTMLElement | null>): Selection {
  const [selected, setSelected] = useState<Selected | null>(null);
  useEffect(() => {
    const document = ref.current?.ownerDocument;
    if (!document) return undefined;
    const changed = () => setSelected(selectedIn(ref.current));
    document.addEventListener('selectionchange', changed);
    return () => document.removeEventListener('selectionchange', changed);
  }, [ref]);
  const clear = useCallback(() => {
    globalThis.getSelection?.()?.removeAllRanges();
    setSelected(null);
  }, []);
  return { selected, clear };
}
