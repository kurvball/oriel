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

export interface FocusOnce {
  target: RefCallback<HTMLElement>;
  scope: RefCallback<HTMLElement>;
  pressed: (element: HTMLElement) => void;
}

export function useFocusOnce(key: string | undefined, guarded: boolean): FocusOnce {
  const element = useRef<HTMLElement | null>(null);
  const area = useRef<HTMLElement | null>(null);
  const fired = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    const next = element.current;
    if (key === undefined || key === fired.current || !next) return;
    fired.current = key;
    const active = next.ownerDocument.activeElement;
    const lost = active === null || active === next.ownerDocument.body;
    if (guarded && !lost && area.current && !area.current.contains(active)) return;
    next.focus();
  }, [key, guarded]);
  const target = useCallback((next: HTMLElement | null) => {
    element.current = next;
  }, []);
  const scope = useCallback((next: HTMLElement | null) => {
    area.current = next;
  }, []);
  const pressed = useCallback((control: HTMLElement) => {
    if (control.ownerDocument.activeElement !== control) control.focus();
  }, []);
  return { target, scope, pressed };
}

export function useCallWhenSet<T>(value: T | undefined, call: (value: T) => void): void {
  const latest = useRef(call);
  const last = useRef<T | undefined>(undefined);
  useLayoutEffect(() => {
    latest.current = call;
  });
  useLayoutEffect(() => {
    if (value === last.current) return;
    last.current = value;
    if (value !== undefined) latest.current(value);
  }, [value]);
}
