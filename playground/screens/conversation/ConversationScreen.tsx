import { Composer, Thread, Turn, useNow } from '@kurvball/oriel';
import {
  formatElapsed,
  fromSnapshots,
  replay,
  span,
  type Recording,
  type Turn as TurnData,
} from '@kurvball/oriel/core';
import { useState } from 'react';
import forked from '../../recordings/forked.json' with { type: 'json' };
import { Choice } from '../../Choice.tsx';
import { isPlaying, positionOf, restarted, sped, stopped, toggled, type Player } from './player.ts';

const RECORDING = forked as Recording;
const RANGE = span(RECORDING)!;
const LENGTH = RANGE.to - RANGE.from;
const MAIN = RECORDING.events.find((event) => event.type === 'run.started')!;
const MAIN_RUN = MAIN.type === 'run.started' ? MAIN.run.id : '';

const SNAPSHOTS = fromSnapshots(
  [
    { at: new Date(RANGE.from).toISOString(), text: '', activity: 'Reading your notes' },
    {
      at: new Date(RANGE.from + 4000).toISOString(),
      text: 'Three ideas',
      activity: 'Checking your sources…',
    },
    {
      at: new Date(RANGE.from + 9000).toISOString(),
      text: 'Three ideas stand out in your notes.',
      activity: 'Writing',
    },
    {
      at: new Date(RANGE.from + 14_000).toISOString(),
      text: 'Three ideas stand out in your notes: a gift message, a saved basket and a reminder.',
      state: 'done',
    },
  ],
  { turn: 'snapshot', run: 'snapshot', speaker: { kind: 'agent', name: 'Assistant' }, scrub: false },
);

export function ConversationScreen() {
  const [player, setPlayer] = useState<Player>(() => stopped(LENGTH));
  const ticking = useNow(250, player.playing ? undefined : 0);
  const now = Math.max(ticking, player.since);
  const position = positionOf(player, now, LENGTH);
  const playing = isPlaying(player, now, LENGTH);
  const model = replay(RECORDING, RANGE.from + position);
  const [queued, setQueued] = useState<string[]>([]);
  const [sent, setSent] = useState<TurnData[]>([]);
  const turns = [...model.turns.filter((turn) => turn.run === MAIN_RUN), ...sent];
  const snapshot = replay(SNAPSHOTS, RANGE.from + position).turns[0];
  const working = model.turns.some((turn) => turn.run === MAIN_RUN && turn.state === 'streaming');
  const clock = RANGE.from + position;
  const send = (text: string) =>
    setSent((before) => [
      ...before,
      {
        id: `sent-${before.length}`,
        run: MAIN_RUN,
        speaker: { kind: 'person', name: 'You' },
        text,
        state: 'done',
        steps: [],
        attachments: [],
        started: new Date(clock).toISOString(),
      },
    ]);
  return (
    <article className="page gate">
      <h1>Conversation</h1>
      <p>
        A Claude Code session that forks two sub-agents, replayed from its recording. Steps fold when a turn
        settles; a second assistant streams whole-text snapshots at the quiet depth.
      </p>
      <fieldset className="controls-row">
        <legend className="hidden">Replay</legend>
        <button
          type="button"
          data-oriel-button="primary"
          onClick={() => setPlayer(toggled(player, Date.now(), LENGTH))}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          data-oriel-button="plain"
          onClick={() => setPlayer(restarted(player, Date.now()))}
        >
          Restart
        </button>
        <Choice
          legend="Speed"
          name="speed"
          value={String(player.speed)}
          onChange={(next) => setPlayer(sped(player, Number(next), Date.now(), LENGTH))}
          options={[
            { value: '1', label: '1×' },
            { value: '4', label: '4×' },
            { value: '16', label: '16×' },
          ]}
        />
        <output aria-label="Moment" aria-live="off">
          {formatElapsed(position)} of {formatElapsed(LENGTH)}
        </output>
      </fieldset>
      <div className="gate-grid">
        <section className="gate-main" aria-labelledby="conversation-heading">
          <h2 id="conversation-heading">{RECORDING.title}</h2>
          <Thread
            turns={turns}
            now={clock}
            markdown="full"
            onStop={() => setPlayer(toggled(player, Date.now(), LENGTH))}
          />
          <Composer
            working={working}
            queued={queued}
            onSend={send}
            onQueue={(text) => setQueued((before) => [...before, text])}
            onUnqueue={(index) => setQueued((before) => before.filter((_, at) => at !== index))}
            onStop={() => setPlayer(toggled(player, Date.now(), LENGTH))}
          />
        </section>
        <section className="gate-side" aria-labelledby="snapshot-heading">
          <h2 id="snapshot-heading">A snapshot stream, at the quiet depth</h2>
          {snapshot ? (
            <Turn
              turn={snapshot}
              depth="quiet"
              now={clock}
              onStop={() => setPlayer(toggled(player, Date.now(), LENGTH))}
            />
          ) : (
            <p>Not started yet.</p>
          )}
        </section>
      </div>
    </article>
  );
}
