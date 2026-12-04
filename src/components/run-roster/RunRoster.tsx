import { useMemo } from 'react';
import { runTree, type AskWaiting, type Run, type TreeNode } from '../../core/index.ts';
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
  const tree = useMemo(() => runTree({ runs, turns: [] }), [runs]);
  if (tree.nodes.length === 0) return <p data-slot="run-roster-empty">{said.empty}</p>;
  const byId = new Map(runs.map((run) => [run.id, run]));
  const childrenOf = (id: string | undefined) => tree.nodes.filter((node) => node.parent === id);
  const item = (node: TreeNode) => {
    const run = byId.get(node.run)!;
    const kids = childrenOf(node.run);
    return (
      <li key={run.id} data-slot="run-roster-item" data-state={run.state}>
        <RunRow
          run={run}
          depth={node.depth}
          waiting={waiting[run.id]}
          subAgents={kids.length}
          selected={run.id === selected}
          now={now}
          onSelect={onSelect}
        />
        {run.activity && run.state === 'working' && <p data-slot="run-roster-activity">{run.activity}</p>}
        {kids.length > 0 && <ul data-slot="run-roster-group">{kids.map(item)}</ul>}
      </li>
    );
  };
  return (
    <ul data-slot="run-roster" aria-label={said.label}>
      {childrenOf(undefined).map(item)}
    </ul>
  );
}
