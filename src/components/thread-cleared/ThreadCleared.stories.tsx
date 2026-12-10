import { ThreadCleared } from './ThreadCleared.tsx';

export default {
  title: 'Oriel/ThreadCleared',
  component: ThreadCleared,
  args: {
    at: '2026-01-15T11:40:00Z',
    who: 'The agent',
    locale: 'en-US',
    timeZone: 'UTC',
    onRevealedChange: () => undefined,
  },
};

export const Cleared = {};

export const Revealed = { args: { revealed: true } };

export const Earlier = { args: { latest: false } };

export const WithoutToggle = { args: { who: undefined, onRevealedChange: undefined } };
