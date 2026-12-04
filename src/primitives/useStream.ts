import { useMemo, useState, useSyncExternalStore } from 'react';

export type Subscribe<T> = (push: (value: T) => void) => () => void;

interface Store<S> {
  listen: (change: () => void) => () => void;
  get: () => S;
}

function storeOf<T, S>(subscribe: Subscribe<T>, reduce: (state: S, value: T) => S, initial: S): Store<S> {
  let state = initial;
  return {
    listen(change) {
      return subscribe((value) => {
        state = reduce(state, value);
        change();
      });
    },
    get: () => state,
  };
}

const latest = <T>(_state: T | undefined, value: T): T | undefined => value;

export function useStream<T>(subscribe: Subscribe<T>): T | undefined;
export function useStream<T, S>(subscribe: Subscribe<T>, reduce: (state: S, value: T) => S, initial: S): S;
export function useStream<T, S>(
  subscribe: Subscribe<T>,
  reduce?: (state: S, value: T) => S,
  initial?: S,
): S | T | undefined {
  const [first] = useState(initial);
  const store = useMemo(() => {
    const fold = (reduce ?? latest) as (state: S | T | undefined, value: T) => S | T | undefined;
    return storeOf<T, S | T | undefined>(subscribe, fold, first);
  }, [subscribe, reduce, first]);
  return useSyncExternalStore(store.listen, store.get, store.get);
}
