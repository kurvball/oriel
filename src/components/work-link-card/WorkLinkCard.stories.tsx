import { CheckMark } from '../../primitives/icons.tsx';
import { WorkLinkCard } from './WorkLinkCard.tsx';

export default {
  title: 'Oriel/WorkLinkCard',
  component: WorkLinkCard,
  args: {
    title: 'Saved carts across devices',
    kind: 'Feature',
    place: 'Shop',
    tag: 'Step 2 of 4',
    about: 'A cart started on the phone is there on the laptop.',
    facts: [
      { name: 'Repository', value: 'shop' },
      { name: 'Branch', value: 'saved-carts' },
    ],
  },
};

export const NeedsYou = {
  args: {
    attention: 'needs',
    state: 'Decision',
    line: 'Approve step 2’s plan',
    reason: 'Step 2’s plan needs your approval',
    next: 'Nothing moves until then · waiting since 8:15',
  },
};

export const AtWork = {
  args: { attention: 'running', state: 'Building', reason: 'Two agents build step 3' },
};

export const New = { args: { attention: 'new', line: 'Merged, nothing to try' } };

export const TitleOnly = {
  args: { kind: undefined, place: undefined, tag: undefined, about: undefined, facts: [] },
};

export const WithIcon = { args: { icon: <CheckMark />, attention: 'new', line: 'Merged, nothing to try' } };
