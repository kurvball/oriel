import type { AskWaiting, Run } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';
import { RunRow } from '../run-row/index.ts';

export interface RunRosterWords {
  label: string;
  empty: string;
}

export const RUN_ROSTER_WORDS: RunRosterWords = {
  label: 'Who is working',
  empty: 'No one is working yet.',
};

export interface RunRosterProps {
  runs: Run[];
  waiting?: Record<string, AskWaiting>;
  selected?: string;
  now?: number;
  onSelect?: (id: string) => void;
  words?: Partial<RunRosterWords>;
}

export function RunRoster({ runs, waiting = {}, selected, now, onSelect, words }: RunRosterProps) {
  const said = useWords('RunRoster', RUN_ROSTER_WORDS, words);
  const known = new Set(runs.map((run) => run.id));
  const rootOf = (run: Run) => !run.parent || !known.has(run.parent);
  const ordered: { run: Run; depth: number }[] = [];
  const visit = (run: Run, depth: number) => {
    ordered.push({ run, depth });
    for (const child of runs.filter((each) => each.parent === run.id)) visit(child, depth + 1);
  };
  for (const run of runs.filter(rootOf)) visit(run, 0);
  if (ordered.length === 0) return <p data-slot="run-roster-empty">{said.empty}</p>;
  return (
    <ul data-slot="run-roster" aria-label={said.label}>
      {ordered.map(({ run, depth }) => (
        <li key={run.id} data-slot="run-roster-item" data-state={run.state}>
          <RunRow
            run={run}
            depth={depth}
            waiting={waiting[run.id]}
            subAgents={runs.filter((each) => each.parent === run.id).length}
            selected={run.id === selected}
            now={now}
            onSelect={onSelect}
          />
          {run.activity && run.state === 'working' && <p data-slot="run-roster-activity">{run.activity}</p>}
        </li>
      ))}
    </ul>
  );
}
