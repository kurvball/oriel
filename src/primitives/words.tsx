import { createContext, useContext, useMemo, type ReactNode } from 'react';

export type WordsByComponent = Record<string, object | undefined>;

const WordsContext = createContext<WordsByComponent>({});

export interface WordsProviderProps {
  words: WordsByComponent;
  children?: ReactNode;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function mergeWords<T extends object>(defaults: T, ...layers: (Partial<T> | object | undefined)[]): T {
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const layer of layers) {
    if (!layer) continue;
    for (const [key, value] of Object.entries(layer)) {
      if (value === undefined) continue;
      out[key] = isRecord(out[key]) && isRecord(value) ? { ...out[key], ...value } : value;
    }
  }
  return out as T;
}

export function WordsProvider({ words, children }: WordsProviderProps) {
  const outer = useContext(WordsContext);
  const value = useMemo(() => {
    const merged: WordsByComponent = { ...outer };
    for (const [name, given] of Object.entries(words)) merged[name] = mergeWords(outer[name] ?? {}, given);
    return merged;
  }, [outer, words]);
  return <WordsContext.Provider value={value}>{children}</WordsContext.Provider>;
}

export function useWords<T extends object>(name: string, defaults: T, given?: Partial<T>): T {
  const all = useContext(WordsContext);
  const shared = all[name];
  return useMemo(() => mergeWords(defaults, shared, given), [defaults, shared, given]);
}
