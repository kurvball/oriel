import { TryAnswer } from './TryAnswer.tsx';

export default {
  title: 'Oriel/TryAnswer',
  component: TryAnswer,
  args: {
    onAnswer: () => undefined,
    words: { when: (at: string) => at.slice(11, 16) },
    tries: [
      {
        works: false,
        note: 'The discount isn’t on the card payment.',
        mode: 'head',
        at: '2026-01-15T11:40:00Z',
        person: 'Sam',
      },
      { works: true, note: '', mode: 'base', at: '2026-01-15T11:32:00Z' },
    ],
  },
};

export const Earlier = {};

export const First = { args: { tries: [] } };

export const Unavailable = {
  args: { unavailable: 'The stage is still starting. Wait for it, then say whether it works.' },
};

export const StageStopped = {
  args: { tries: [], onAnswer: () => 'The stage stopped. Start it again, then save your try.' },
};
