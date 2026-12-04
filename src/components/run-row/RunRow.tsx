import type { AskWaiting, Run } from '../../core/index.ts';
import { Elapsed } from '../elapsed/index.ts';
import { StatusWord } from '../status-word/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface RunRowWords {
  subAgents: (count: number) => string;
}

export const RUN_ROW_WORDS: RunRowWords = {
  subAgents: (count) => `${count} ${count === 1 ? 'sub-agent' : 'sub-agents'}`,
};

export interface RunRowProps {
  run: Run;
  waiting?: AskWaiting;
  subAgents?: number;
  depth?: number;
  selected?: boolean;
  now?: number;
  onSelect?: (id: string) => void;
  words?: Partial<RunRowWords>;
}

export function RunRow({
  run,
  waiting,
  subAgents = 0,
  depth = 0,
  selected = false,
  now,
  onSelect,
  words,
}: RunRowProps) {
  const said = useWords('RunRow', RUN_ROW_WORDS, words);
  const status = run.state === 'waiting' && waiting ? waiting : run.state;
  const parts = (
    <>
      <span data-slot="run-row-title">{run.title}</span>
      <StatusWord status={status} />
      <Elapsed from={run.started} to={run.ended} now={now} />
      {subAgents > 0 && <span data-slot="run-row-sub-agents">{said.subAgents(subAgents)}</span>}
    </>
  );
  return (
    <div
      data-slot="run-row"
      data-state={run.state}
      data-selected={selected || undefined}
      style={{ '--oriel-depth': depth } as Record<string, number>}
    >
      {onSelect ? (
        <button
          type="button"
          data-slot="run-row-button"
          aria-current={selected || undefined}
          onClick={() => onSelect(run.id)}
        >
          {parts}
        </button>
      ) : (
        <div data-slot="run-row-body">{parts}</div>
      )}
    </div>
  );
}
