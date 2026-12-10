import { clockOf, type ClockZone } from '../../primitives/clock.ts';
import { useWords } from '../../primitives/words.tsx';

export interface PhaseJointWords {
  phase: (phase: number) => string;
  label: (phase: number, time: string | undefined) => string;
  fresh: (phase: number) => string;
  notes: string;
  notesLabel: (phase: number) => string;
  stopped: (phase: number) => string;
  time: (at: string, zone: ClockZone) => string;
}

export const PHASE_JOINT_WORDS: PhaseJointWords = {
  phase: (phase) => `Phase ${phase}`,
  label: (phase, time) => (time === undefined ? `Phase ${phase}` : `Phase ${phase}, at ${time}`),
  fresh: (phase) => `Started phase ${phase} fresh from its notes`,
  notes: 'See them',
  notesLabel: (phase) => `See them, the notes phase ${phase} started from`,
  stopped: (phase) =>
    phase > 1
      ? `It was stopped, so it kept nothing from phase ${phase - 1}.`
      : 'It was stopped, so it kept nothing.',
  time: clockOf,
};

export interface PhaseJointProps {
  phase: number;
  title?: string;
  at?: string;
  fresh?: boolean;
  stopped?: boolean;
  locale?: string;
  timeZone?: string;
  onNotes?: () => void;
  words?: Partial<PhaseJointWords>;
}

export function PhaseJoint({
  phase,
  title,
  at,
  fresh = false,
  stopped = false,
  locale,
  timeZone,
  onNotes,
  words,
}: PhaseJointProps) {
  const said = useWords('PhaseJoint', PHASE_JOINT_WORDS, words);
  return (
    <div
      data-slot="phase-joint"
      role="note"
      aria-label={said.label(phase, at === undefined ? undefined : said.time(at, { locale, timeZone }))}
      data-fresh={fresh || undefined}
      data-stopped={stopped || undefined}
    >
      <span data-slot="phase-joint-name">
        <span data-slot="phase-joint-phase">{said.phase(phase)}</span>
        {title && (
          <>
            {' '}
            <span data-slot="phase-joint-title">{title}</span>
          </>
        )}
      </span>
      {(fresh || stopped) && (
        <span data-slot="phase-joint-news">
          {fresh && <span data-slot="phase-joint-fresh">{said.fresh(phase)}</span>}
          {fresh && onNotes && (
            <button
              type="button"
              data-slot="phase-joint-notes"
              aria-label={said.notesLabel(phase)}
              onClick={onNotes}
            >
              {said.notes}
            </button>
          )}
          {stopped && <span data-slot="phase-joint-stopped">{said.stopped(phase)}</span>}
        </span>
      )}
    </div>
  );
}
