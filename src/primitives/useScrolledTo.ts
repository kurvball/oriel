import { useLayoutEffect, useRef } from 'react';

const NONE: readonly unknown[] = [];

const same = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((each, at) => Object.is(each, b[at]));

export function useScrolledTo(
  key: string | undefined,
  find: (key: string) => HTMLElement | null | undefined,
  block: ScrollLogicalPosition = 'start',
  again: readonly unknown[] = NONE,
): void {
  const latest = useRef(find);
  const last = useRef<{ key: string | undefined; again: readonly unknown[] }>({
    key: undefined,
    again: NONE,
  });
  useLayoutEffect(() => {
    latest.current = find;
  });
  useLayoutEffect(() => {
    if (key === last.current.key && same(again, last.current.again)) return;
    const element = key === undefined ? undefined : latest.current(key);
    if (key !== undefined && !element) return;
    last.current = { key, again };
    if (element && typeof element.scrollIntoView === 'function') element.scrollIntoView({ block });
  });
}
