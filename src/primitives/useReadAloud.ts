import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useHost, type Speech } from './host.tsx';

interface Heard {
  text: string;
  lang: string | undefined;
  speech: Speech;
}

let reading: object | undefined;
let heard: Heard | undefined;
let stopping: (() => void) | undefined;
let turn = 0;
const listeners = new Set<() => void>();

function tell(reader: object | undefined) {
  if (reading === reader) return;
  reading = reader;
  for (const listener of listeners) listener();
}

function listen(change: () => void): () => void {
  listeners.add(change);
  return () => {
    listeners.delete(change);
  };
}

const current = () => reading;

const nobody = () => undefined;

function stopReading() {
  turn += 1;
  const stop = stopping;
  stopping = undefined;
  heard = undefined;
  tell(undefined);
  try {
    stop?.();
  } catch {
    stopping = undefined;
  }
}

function startReading(reader: object, said: Heard) {
  stopReading();
  const mine = turn;
  let finished = false;
  const done = () => {
    finished = true;
    if (mine !== turn) return;
    stopping = undefined;
    heard = undefined;
    tell(undefined);
  };
  heard = said;
  tell(reader);
  try {
    const stop = said.speech.speak(said.text, { lang: said.lang, done });
    if (finished || mine !== turn) return;
    stopping = stop;
  } catch {
    done();
  }
}

const same = (said: Heard | undefined, text: string, lang: string | undefined, speech: Speech | null) =>
  said !== undefined && said.text === text && said.lang === lang && said.speech === speech;

export interface ReadAloud {
  reading: boolean;
  available: boolean;
  read: () => void;
  stop: () => void;
}

export function useReadAloud(text: string, lang?: string): ReadAloud {
  const [me] = useState(() => ({}));
  const { speech } = useHost();
  const subscribe = useCallback(
    (change: () => void) => (speech ? speech.subscribe(change) : () => undefined),
    [speech],
  );
  const available = useSyncExternalStore(
    subscribe,
    () => speech?.available(lang) ?? false,
    () => false,
  );
  const now = useSyncExternalStore(listen, current, nobody);
  useEffect(() => {
    if (reading === me && !same(heard, text, lang, speech)) stopReading();
  }, [me, text, lang, speech]);
  useEffect(
    () => () => {
      if (reading === me) stopReading();
    },
    [me],
  );
  return {
    reading: now === me,
    available,
    read: () => {
      if (speech && available && text.trim() !== '') startReading(me, { text, lang, speech });
    },
    stop: () => {
      if (reading === me) stopReading();
    },
  };
}
