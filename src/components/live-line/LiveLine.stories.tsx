import { LiveLine } from './LiveLine.tsx';

const NOW = Date.parse('2026-01-15T12:00:00Z');

export default {
  title: 'Oriel/LiveLine',
  component: LiveLine,
  args: { activity: 'Reading the sources', started: '2026-01-15T11:59:48Z', now: NOW },
};

export const Working = {};

export const Waiting = {
  args: { state: 'waiting', activity: undefined, started: '2026-01-15T11:58:57Z' },
};

export const WithStop = {
  args: { activity: 'Checking your sources…', onStop: () => {} },
};
