import { Callout } from './Callout.tsx';

export default {
  title: 'Oriel/Callout',
  component: Callout,
  args: { tone: 'note', children: 'The tests ran on a copy of the data.' },
};

export const Note = {};

export const Tip = { args: { tone: 'tip', children: 'Run it with --details to keep each result.' } };

export const Important = { args: { tone: 'important', children: 'A merge to main releases the package.' } };

export const Warning = {
  args: { tone: 'warning', children: 'Saved baskets from before 2.3 keep their old totals.' },
};

export const Caution = {
  args: {
    tone: 'caution',
    title: 'This cannot be undone',
    children: 'Pushing now overwrites the remote branch.',
  },
};
