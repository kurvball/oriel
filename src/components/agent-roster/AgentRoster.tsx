import { useId, useState, type ReactNode } from 'react';
import type { RunState } from '../../core/index.ts';
import { ChevronMark } from '../../primitives/icons.tsx';
import { useWords } from '../../primitives/words.tsx';
import type { PlanItemState } from '../phase-plan/index.ts';
import { ReviewRounds, type ReviewRound } from '../review-rounds/index.ts';
import { StatusWord } from '../status-word/index.ts';

export interface RosterWork {
  id: string;
  title: string;
  phase?: number;
  state: PlanItemState;
  rounds?: ReviewRound[];
}

export interface RosterAgent {
  id: string;
  name: string;
  mark?: ReactNode;
  role?: string;
  model?: string;
  does?: string;
  now?: string;
  where?: string;
  state: RunState;
  work?: RosterWork[];
}

export interface AgentRosterWords {
  label: string;
  states: Record<RunState, string>;
  work: (count: number) => string;
  workStates: Record<PlanItemState, string>;
  phased: (phase: number, state: string) => string;
  where: (where: string) => string;
  outOfRounds: string;
  limit: (rounds: number) => string;
  empty: string;
}

export const AGENT_ROSTER_WORDS: AgentRosterWords = {
  label: 'Agents',
  states: { working: 'Working', waiting: 'Waiting', done: 'Done', failed: 'Failed', stopped: 'Stopped' },
  work: (count) => `Its work: ${count} ${count === 1 ? 'item' : 'items'}`,
  workStates: {
    planned: 'Planned',
    waits: 'Waits',
    building: 'Building',
    done: 'Passed',
    stopped: 'Stopped',
  },
  phased: (phase, state) => `Phase ${phase} · ${state}`,
  where: (where) => `In ${where}`,
  outOfRounds: 'Out of rounds',
  limit: (rounds) => `Each item gets up to ${rounds} ${rounds === 1 ? 'round' : 'rounds'} of review.`,
  empty: 'No agents yet',
};

const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5' } as const;

export interface AgentRosterProps {
  agents: RosterAgent[];
  open?: string[];
  onOpenChange?: (open: string[]) => void;
  limit?: number;
  level?: 2 | 3 | 4 | 5;
  words?: Partial<AgentRosterWords>;
}

export function AgentRoster({ agents, open, onOpenChange, limit, level = 3, words }: AgentRosterProps) {
  const said = useWords('AgentRoster', AGENT_ROSTER_WORDS, words);
  const id = useId();
  const [own, setOwn] = useState<string[]>([]);
  const opened = open ?? own;
  const change = (next: string[]) => {
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const Heading = HEADINGS[level];
  if (agents.length === 0) return <p data-slot="agent-roster-empty">{said.empty}</p>;
  return (
    <div data-slot="agent-roster">
      <ul data-slot="agent-roster-agents" aria-label={said.label}>
        {agents.map((agent, at) => {
          const work = agent.work ?? [];
          const isOpen = opened.includes(agent.id);
          const part = `${id}-${at}`;
          return (
            <li key={agent.id} data-slot="agent-roster-agent" data-state={agent.state}>
              <div data-slot="agent-roster-head">
                {agent.mark !== undefined && (
                  <span data-slot="agent-roster-mark" aria-hidden="true">
                    {agent.mark}
                  </span>
                )}
                <Heading data-slot="agent-roster-name" id={`${part}-name`}>
                  {agent.name}
                </Heading>
                {agent.role && <span data-slot="agent-roster-role">{agent.role}</span>}
                {agent.model && <span data-slot="agent-roster-model">{agent.model}</span>}
                <StatusWord status={agent.state} label={said.states[agent.state]} />
              </div>
              {agent.now && <p data-slot="agent-roster-now">{agent.now}</p>}
              {agent.does && <p data-slot="agent-roster-does">{agent.does}</p>}
              {agent.where && <p data-slot="agent-roster-where">{said.where(agent.where)}</p>}
              {work.length > 0 && (
                <>
                  <button
                    type="button"
                    id={`${part}-toggle`}
                    data-slot="agent-roster-toggle"
                    aria-expanded={isOpen}
                    aria-controls={`${part}-work`}
                    aria-labelledby={`${part}-name ${part}-toggle`}
                    onClick={() =>
                      change(isOpen ? opened.filter((each) => each !== agent.id) : [...opened, agent.id])
                    }
                  >
                    <ChevronMark />
                    {said.work(work.length)}
                  </button>
                  <ol
                    data-slot="agent-roster-work"
                    id={`${part}-work`}
                    aria-labelledby={`${part}-name`}
                    hidden={!isOpen}
                  >
                    {work.map((item) => {
                      const state =
                        item.state === 'stopped' && item.rounds?.at(-1)?.outcome === 'stopped'
                          ? said.outOfRounds
                          : said.workStates[item.state];
                      return (
                        <li
                          key={`${item.phase ?? ''}:${item.id}`}
                          data-slot="agent-roster-item"
                          data-state={item.state}
                        >
                          <span data-slot="agent-roster-item-head">
                            <span data-slot="agent-roster-item-title">{item.title}</span>{' '}
                            <span data-slot="agent-roster-item-state">
                              {item.phase === undefined ? state : said.phased(item.phase, state)}
                            </span>
                          </span>
                          {item.rounds && (
                            <ReviewRounds title={item.title} rounds={item.rounds} limit={limit} />
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {limit !== undefined && limit > 0 && <p data-slot="agent-roster-limit">{said.limit(limit)}</p>}
    </div>
  );
}
