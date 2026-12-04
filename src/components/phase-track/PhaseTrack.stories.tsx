import { PhaseTrack } from './PhaseTrack.tsx';

const phases = (states: ('done' | 'now' | 'next' | 'held')[]) =>
  ['Plan the change', 'Threads and cards', 'Review and send', 'Release'].map((label, at) => ({
    id: `p${at + 1}`,
    label,
    state: states[at]!,
  }));

export default {
  title: 'Oriel/PhaseTrack',
  component: PhaseTrack,
  args: { phases: phases(['now', 'next', 'next', 'next']) },
};

export const Start = {};

export const Midway = { args: { phases: phases(['done', 'now', 'next', 'next']) } };

export const Held = { args: { phases: phases(['done', 'held', 'next', 'next']) } };

export const Done = { args: { phases: phases(['done', 'done', 'done', 'done']) } };
