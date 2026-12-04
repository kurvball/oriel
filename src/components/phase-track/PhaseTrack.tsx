import { useWords } from '../../primitives/words.tsx';

export const PHASE_STATES = ['done', 'now', 'next', 'held'] as const;
export type PhaseState = (typeof PHASE_STATES)[number];

export interface Phase {
  id: string;
  label: string;
  state: PhaseState;
}

export interface PhaseTrackWords {
  label: string;
  states: Record<PhaseState, string>;
  where: (at: number, count: number, label: string, state: PhaseState) => string;
}

export const PHASE_TRACK_WORDS: PhaseTrackWords = {
  label: 'Phases',
  states: { done: 'Done', now: 'Now', next: 'Next', held: 'Held' },
  where: (at, count, label, state) => `Phase ${at} of ${count}: ${label}${state === 'held' ? ', held' : ''}`,
};

export interface PhaseTrackProps {
  phases: Phase[];
  words?: Partial<PhaseTrackWords>;
}

export function PhaseTrack({ phases, words }: PhaseTrackProps) {
  const said = useWords('PhaseTrack', PHASE_TRACK_WORDS, words);
  const current = phases.findIndex((phase) => phase.state === 'now' || phase.state === 'held');
  const done = phases.every((phase) => phase.state === 'done');
  return (
    <div data-slot="phase-track" data-done={done || undefined}>
      <ol data-slot="phase-track-list" aria-label={said.label}>
        {phases.map((phase) => (
          <li
            key={phase.id}
            data-slot="phase-track-phase"
            data-state={phase.state}
            aria-current={phase.state === 'now' || phase.state === 'held' ? 'step' : undefined}
          >
            <span data-slot="phase-track-mark" aria-hidden="true" />
            <span data-slot="phase-track-label">{phase.label}</span>
            <span data-slot="phase-track-state">{said.states[phase.state]}</span>
          </li>
        ))}
      </ol>
      {current !== -1 && (
        <p data-slot="phase-track-where">
          {said.where(current + 1, phases.length, phases[current]!.label, phases[current]!.state)}
        </p>
      )}
    </div>
  );
}
