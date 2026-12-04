import { StateView } from './StateView.tsx';

export default {
  title: 'Oriel/StateView',
  component: StateView,
  args: { kind: 'loading' },
};

export const Loading = {};

export const Empty = { args: { kind: 'empty' } };

export const Offline = { args: { kind: 'offline' } };

export const Blocked = {
  args: { kind: 'blocked', says: 'This starts once the review of the coupon rules is done.' },
};

export const Generating = { args: { kind: 'generating' } };

export const Permission = { args: { kind: 'permission' } };

export const Failure = { args: { kind: 'failure', action: { label: 'Try again', onClick: () => {} } } };

export const Recovery = { args: { kind: 'recovery' } };
