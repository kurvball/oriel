import { UsageMeter } from './UsageMeter.tsx';

export default {
  title: 'Oriel/UsageMeter',
  component: UsageMeter,
  args: { value: 0.42, label: 'The weekly window' },
};

export const Under = {};

export const WithAMark = {
  args: { mark: 0.85, valueText: '42% used. Agents stop at 85%.' },
};

export const Near = {
  args: {
    value: 0.78,
    mark: 0.85,
    state: 'near',
    valueText: '78% used. Agents stop at 85%. Near the limit.',
  },
};

export const Stopped = {
  args: {
    value: 0.88,
    mark: 0.85,
    state: 'stopped',
    valueText: '88% used. Agents stop at 85%. Agents have stopped.',
  },
};

export const Full = {
  args: { value: 1, state: 'full', label: 'The 5-hour window', valueText: '100% used. Used up.' },
};

export const Empty = {
  args: { value: 0 },
};
