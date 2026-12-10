import { PhaseJoint } from './PhaseJoint.tsx';

export default {
  title: 'Oriel/PhaseJoint',
  component: PhaseJoint,
  args: {
    phase: 2,
    title: 'Saved searches in the side list',
    fresh: true,
    onNotes: () => undefined,
  },
};

export const Fresh = {};

export const WithTime = { args: { at: '2026-01-15T11:40:00Z', locale: 'en-US', timeZone: 'UTC' } };

export const WithoutNotes = { args: { onNotes: undefined } };

export const Stopped = { args: { stopped: true } };

export const Untitled = { args: { title: undefined, fresh: false, onNotes: undefined } };
