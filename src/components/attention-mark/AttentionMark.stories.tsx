import { AttentionMark } from './AttentionMark.tsx';

export default {
  title: 'Oriel/AttentionMark',
  component: AttentionMark,
  args: { attention: 'needs', spoken: true },
};

export const NeedsYou = {};

export const AtWork = { args: { attention: 'running' } };

export const New = { args: { attention: 'new' } };

export const Silent = { args: { spoken: false } };
