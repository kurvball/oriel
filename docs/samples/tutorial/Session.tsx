import { Composer, Thread, WordsProvider } from '@kurvball/oriel';
import { replay, type Recording, type Turn } from '@kurvball/oriel/core';
import { useState } from 'react';
import recording from './recording.json' with { type: 'json' };

const start = replay(recording as Recording).turns;

export function Session() {
  const [turns, setTurns] = useState<Turn[]>(start);
  const send = (text: string) =>
    setTurns((before) => [
      ...before,
      {
        id: `mine-${before.length}`,
        run: 'r1',
        speaker: { kind: 'person', name: 'Robin' },
        text,
        state: 'done',
        steps: [],
        attachments: [],
        started: new Date().toISOString(),
      },
    ]);
  return (
    <WordsProvider words={{ Composer: { placeholder: 'Ask about the basket' } }}>
      <Thread turns={turns} markdown="full" />
      <Composer onSend={send} />
    </WordsProvider>
  );
}
