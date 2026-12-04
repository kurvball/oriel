import { Ask, AskList, Decided, PhaseTrack, RunRow, type AskAnswer } from '@kurvball/oriel';
import { combine, reduce, replay, span, type Recording } from '@kurvball/oriel/core';
import { useRef, useState } from 'react';
import asks from '../../recordings/asks.json' with { type: 'json' };
import trouble from '../../recordings/trouble.json' with { type: 'json' };
import { HAND_WRITTEN } from './events.ts';

const ALL = combine(asks as Recording, trouble as Recording, HAND_WRITTEN);
const NOW = span(ALL)!.to + 60_000;
const START = replay(ALL);
const AT = new Date(NOW).toISOString();

const PHASES = [
  { id: 'p1', label: 'Index the orders', state: 'done' as const },
  { id: 'p2', label: 'Search by number, name and date', state: 'held' as const },
  { id: 'p3', label: 'Search as you type', state: 'next' as const },
];

const focus = (element: HTMLElement | null) => element?.focus();

export function InboxScreen() {
  const [model, setModel] = useState(START);
  const [open, setOpen] = useState<string | null>(null);
  const waitingHeading = useRef<HTMLHeadingElement>(null);
  const answer = (id: string, given: AskAnswer) => {
    setModel((before) =>
      reduce(before, {
        type: 'ask.closed',
        at: AT,
        ask: id,
        state: 'answered',
        answer: { ...given, by: 'You' },
      }),
    );
    if (open === id) waitingHeading.current?.focus();
    setOpen(null);
  };
  const reopen = (id: string) =>
    setModel((before) => {
      const known = before.asks.find((each) => each.id === id);
      if (!known) return before;
      const { state: _state, answer: _answer, asked: _asked, ...ask } = known;
      return reduce(before, { type: 'ask.opened', at: AT, ask });
    });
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
        <section aria-labelledby="inbox-runs" className="inbox-runs">
          <h2 id="inbox-runs">Runs</h2>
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
        </section>
        <section className="inbox-main" aria-labelledby="inbox-asks">
          <h2 id="inbox-asks" ref={waitingHeading} tabIndex={-1}>
            Waiting on you
          </h2>
          <div className="inbox-track">
            <PhaseTrack phases={PHASES} />
          </div>
          <AskList asks={model.asks} runs={model.runs} now={NOW} onOpen={setOpen} onAnswer={answer} />
          {selected && (
            <div className="inbox-open">
              <Ask
                key={selected.id}
                ask={selected}
                now={NOW}
                ref={focus}
                onAnswer={(given) => answer(selected.id, given)}
              />
            </div>
          )}
          {decided.length > 0 && (
            <>
              <h2>Decided</h2>
              <ul className="inbox-decided">
                {decided.map((each) => (
                  <li key={each.id}>
                    <Decided ask={each} onChange={each.state === 'answered' ? reopen : undefined} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </article>
  );
}
