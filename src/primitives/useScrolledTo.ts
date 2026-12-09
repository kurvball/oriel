import { useLayoutEffect, useRef } from 'react';

export function useScrolledTo(
  key: string | undefined,
  find: (key: string) => HTMLElement | null | undefined,
  block: ScrollLogicalPosition = 'start',
): void {
  const latest = useRef(find);
  const last = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    latest.current = find;
  });
  useLayoutEffect(() => {
    if (key === last.current) return;
    last.current = key;
    if (key === undefined) return;
    const element = latest.current(key);
    if (element && typeof element.scrollIntoView === 'function') element.scrollIntoView({ block });
  }, [key, block]);
}
