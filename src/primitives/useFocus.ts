import { useCallback, useLayoutEffect, useRef, type RefCallback } from 'react';

export interface FocusOnMount {
  arm: () => void;
  ref: RefCallback<HTMLElement>;
}

export function useFocusOnMount(): FocusOnMount {
  const armed = useRef(false);
  useLayoutEffect(() => {
    armed.current = false;
  });
  const arm = useCallback(() => {
    armed.current = true;
  }, []);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element || !armed.current) return;
    armed.current = false;
    element.focus();
  }, []);
  return { arm, ref };
}

export function useFocusOnChange(key: string | undefined): RefCallback<HTMLElement> {
  const element = useRef<HTMLElement | null>(null);
  const last = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (key === last.current) return;
    last.current = key;
    if (key !== undefined) element.current?.focus();
  }, [key]);
  return useCallback((next: HTMLElement | null) => {
    element.current = next;
  }, []);
}

export function scrollNearest(element: HTMLElement | null): void {
  const box = element?.offsetParent;
  if (!element || !(box instanceof HTMLElement)) return;
  const top = element.offsetTop;
  const bottom = top + element.offsetHeight;
  if (top < box.scrollTop) box.scrollTop = top;
  else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
}
