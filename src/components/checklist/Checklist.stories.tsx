import type { ChecklistItem } from './Checklist.tsx';
import { Checklist } from './Checklist.tsx';

const steps: ChecklistItem[] = [
  { id: 'open', label: 'Open the basket with two items in it', state: 'done' },
  { id: 'coupon', label: 'Enter the coupon SAVE10', state: 'done' },
  { id: 'total', label: 'Check the total drops by ten percent', state: 'now' },
  { id: 'pay', label: 'Go on to pay, and check the total holds', state: 'next' },
];

const starting: ChecklistItem[] = [
  { id: 'copy', label: 'Copy the branch', state: 'done', took: 4_000 },
  { id: 'install', label: 'Install what it needs', state: 'done', took: 83_000 },
  { id: 'serve', label: 'Start the web server', state: 'now' },
  { id: 'open', label: 'Open the page to try', state: 'next' },
];

export default {
  title: 'Oriel/Checklist',
  component: Checklist,
  args: { items: steps, numbered: true, counted: true, words: { label: 'Steps to try' } },
};

export const Numbered = {};

export const Plain = { args: { numbered: false, counted: false } };

export const AllDone = {
  args: { items: steps.map((step) => ({ ...step, state: 'done' })) },
};

export const NotStarted = {
  args: { items: steps.map((step) => ({ ...step, state: 'next' })) },
};

export const Timed = {
  args: {
    items: starting,
    numbered: false,
    counted: false,
    timed: true,
    words: { label: 'What happens first' },
  },
};
