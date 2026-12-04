import { Ask, AskList, Decided, PhaseTrack, RunRow, type AskAnswer } from '@kurvball/oriel';
import { combine, reduce, replay, span, type Ask as AskData, type Recording } from '@kurvball/oriel/core';
import { useState } from 'react';
import asks from '../../recordings/asks.json' with { type: 'json' };
import trouble from '../../recordings/trouble.json' with { type: 'json' };
import { HAND_WRITTEN } from './events.ts';

const ALL = combine(asks as Recording, trouble as Recording, HAND_WRITTEN);
const NOW = span(ALL)!.to + 60_000;
const START = replay(ALL);

const PHASES = [
  { id: 'p1', label: 'Index the orders', state: 'done' as const },
  { id: 'p2', label: 'Search by number, name and date', state: 'held' as const },
  { id: 'p3', label: 'Search as you type', state: 'next' as const },
];

export function InboxScreen() {
  const [model, setModel] = useState(START);
  const [open, setOpen] = useState<string | null>(null);
  const answer = (id: string, given: AskAnswer) => {
    setModel((before) =>
      reduce(before, {
        type: 'ask.closed',
        at: new Date(NOW).toISOString(),
        ask: id,
        state: 'answered',
        answer: { ...given, by: 'You' },
      }),
    );
    setOpen(null);
  };
  const reopen = (id: string) =>
    setModel((before) => ({
      ...before,
      asks: before.asks.map((each) =>
        each.id === id ? ({ ...each, state: 'open', answer: undefined } as AskData) : each,
      ),
    }));
  const selected = model.asks.find((each) => each.id === open && each.state === 'open');
  const waitingOf = (run: string) =>
    model.asks.find((each) => each.run === run && each.state === 'open')?.waiting;
  const decided = model.asks.filter((each) => each.state !== 'open');
  return (
    <article className="page gate">
      <h1>Inbox</h1>
      <p>
        Asks gathered across four runs, grouped by what waiting costs you. Answer from a row, or open one to
        read it.
      </p>
      <div className="inbox-grid">
        <nav aria-label="Runs" className="inbox-runs">
          <ul>
            {model.runs
              .filter((run) => !run.parent)
              .map((run) => (
                <li key={run.id}>
                  <RunRow
                    run={{ ...run, state: waitingOf(run.id) ? 'waiting' : run.state }}
                    waiting={waitingOf(run.id)}
                    now={NOW}
                  />
                </li>
              ))}
          </ul>
        </nav>
        <section className="inbox-main" aria-labelledby="inbox-asks">
          <h2 id="inbox-asks">Waiting on you</h2>
          <div className="inbox-track">
            <PhaseTrack phases={PHASES} />
          </div>
          <AskList asks={model.asks} runs={model.runs} now={NOW} onOpen={setOpen} onAnswer={answer} />
          {selected && (
            <div className="inbox-open">
              <Ask ask={selected} now={NOW} onAnswer={(given) => answer(selected.id, given)} />
            </div>
          )}
          <h2>Decided</h2>
          <ul className="inbox-decided">
            {decided.map((each) => (
              <li key={each.id}>
                <Decided ask={each} onChange={each.state === 'answered' ? reopen : undefined} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
