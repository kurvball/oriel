import { WorkLinkCard } from '../work-link-card/index.ts';
import { WorkLink } from './WorkLink.tsx';

const actions = [
  { id: 'pin', label: 'Pin to the top', onSelect: () => {} },
  { id: 'archive', label: 'Archive', unavailable: 'Once it’s merged or closed', onSelect: () => {} },
];

export default {
  title: 'Oriel/WorkLink',
  component: WorkLink,
  args: { name: 'Saved carts', title: 'Saved carts across devices', onOpen: () => {}, actions },
};

export const Quiet = {};

export const NeedsYou = {
  args: {
    attention: 'needs',
    line: 'Approve step 2’s plan',
    card: (
      <WorkLinkCard
        attention="needs"
        state="Decision"
        line="Approve step 2’s plan"
        reason="Step 2’s plan needs your approval"
        next="Nothing moves until then · waiting since 8:15"
        kind="Feature"
        place="Shop"
        title="Saved carts across devices"
        facts={[{ name: 'Repository', value: 'shop' }]}
      />
    ),
  },
};

export const AtWork = { args: { attention: 'running', reason: 'Two agents build step 3' } };

export const New = { args: { attention: 'new', line: 'Merged, nothing to try' } };

export const Current = { args: { attention: 'needs', line: 'Answer the agent’s question', current: true } };

export const Finished = {
  args: { name: 'Receipt emails', title: 'Receipt emails', finished: true, reason: 'Merged' },
};

export const QuickFix = {
  args: {
    name: 'Coupon rounding',
    title: 'Coupon rounding',
    kind: 'fix',
    attention: 'running',
    reason: 'One agent fixes it',
  },
};

export const Spike = {
  args: {
    name: 'Faster search',
    title: 'Try a faster search index',
    kind: 'spike',
    attention: 'needs',
    line: 'Say which way to go',
  },
};

export const WithoutActions = {
  args: { actions: undefined, attention: 'running', reason: 'Two agents build step 3' },
};
