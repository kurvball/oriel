import { useLayoutEffect, useRef } from 'react';

export function useTold<T extends object>(told: T | undefined, tell: (told: T) => void): void {
  const latest = useRef(tell);
  useLayoutEffect(() => {
    latest.current = tell;
  });
  useLayoutEffect(() => {
    if (told !== undefined) latest.current(told);
  }, [told]);
}
