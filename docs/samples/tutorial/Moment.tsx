import { Thread } from '@kurvball/oriel';
import { replay, span, type Recording } from '@kurvball/oriel/core';
import { useState } from 'react';
import recording from './recording.json' with { type: 'json' };

const range = span(recording as Recording)!;

export function Moment() {
  const [at, setAt] = useState(range.to);
  const model = replay(recording as Recording, at);
  return (
    <>
      <label>
        Moment
        <input
          type="range"
          min={range.from}
          max={range.to}
          step={1000}
          value={at}
          onChange={(event) => setAt(Number(event.target.value))}
        />
      </label>
      <Thread turns={model.turns} markdown="full" />
    </>
  );
}
