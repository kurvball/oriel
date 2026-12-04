import { useEffect, useState } from 'react';

export function useNow(every = 1000, now?: number): number {
  const [ticked, setTicked] = useState(() => now ?? Date.now());
  const frozen = now !== undefined;
  useEffect(() => {
    if (frozen) return undefined;
    const timer = setInterval(() => setTicked(Date.now()), Math.max(16, every));
    return () => clearInterval(timer);
  }, [every, frozen]);
  return now ?? ticked;
}
