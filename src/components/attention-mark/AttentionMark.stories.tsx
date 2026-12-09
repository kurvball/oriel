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

export const QuickFix = { args: { attention: 'none', kind: 'fix' } };

export const QuickFixNeedsYou = { args: { kind: 'fix' } };

export const SpikeAtWork = { args: { attention: 'running', kind: 'spike' } };

export const SpikeNew = { args: { attention: 'new', kind: 'spike' } };
