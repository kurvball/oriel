import { UsageWindow } from './UsageWindow.tsx';

export default {
  title: 'Oriel/UsageWindow',
  component: UsageWindow,
  args: { name: 'The 5-hour window', used: 0.42, resets: 'Resets at 15:00, in 1 h 48 min' },
};

export const Under = {};

export const WithAReserve = {
  args: { name: 'The weekly window', used: 0.31, stop: 0.85, resets: 'Resets Monday at 9:00' },
};

export const AStopWithoutAReset = {
  args: { name: 'The weekly window', used: 0.31, stop: 0.85, resets: undefined },
};

export const Near = {
  args: { used: 0.88 },
};

export const NearTheStop = {
  args: { name: 'The weekly window', used: 0.76, stop: 0.85, resets: 'Resets Monday at 9:00' },
};

export const Stopped = {
  args: { name: 'The weekly window', used: 0.86, stop: 0.85, resets: 'Resets Monday at 9:00' },
};

export const UsedUp = {
  args: { used: 1, resets: 'Resets at 15:00, in 12 min' },
};

export const Bare = {
  args: { resets: undefined, used: 0 },
};
