import { Thread } from '@kurvball/oriel';
import { replay, type Recording } from '@kurvball/oriel/core';
import '@kurvball/oriel/styles.css';
import recording from './recording.json' with { type: 'json' };

const model = replay(recording as Recording);

export function Replay() {
  return <Thread turns={model.turns} markdown="full" />;
}
