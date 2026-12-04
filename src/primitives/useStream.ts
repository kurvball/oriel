import { useEffect, useRef, useState } from 'react';

export type Subscribe<T> = (push: (value: T) => void) => () => void;

const latest = <T>(_state: T | undefined, value: T): T | undefined => value;

export function useStream<T>(subscribe: Subscribe<T>): T | undefined;
export function useStream<T, S>(subscribe: Subscribe<T>, reduce: (state: S, value: T) => S, initial: S): S;
export function useStream<T, S>(
  subscribe: Subscribe<T>,
  reduce?: (state: S, value: T) => S,
  initial?: S,
): S | T | undefined {
  const fold = (reduce ?? latest) as (state: S | T | undefined, value: T) => S | T | undefined;
  const folding = useRef(fold);
  useEffect(() => {
    folding.current = fold;
  });
  const [first] = useState<S | T | undefined>(initial);
  const [held, setHeld] = useState({ subscribe, value: first });
  useEffect(() => {
    let fresh = true;
    return subscribe((value) => {
      const restart = fresh;
      fresh = false;
      setHeld((before) => ({
        subscribe,
        value: folding.current(restart || before.subscribe !== subscribe ? first : before.value, value),
      }));
    });
  }, [subscribe, first]);
  return held.subscribe === subscribe ? held.value : first;
}
