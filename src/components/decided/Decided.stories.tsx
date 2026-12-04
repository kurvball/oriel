import { PERMISSION, QUESTION } from '../../../test/fixtures/stories.ts';
import { Decided } from './Decided.tsx';

const at = '2026-01-15T11:59:00Z';

export default {
  title: 'Oriel/Decided',
  component: Decided,
  args: {
    ask: { ...PERMISSION, state: 'answered', answer: { choice: 'allow', by: 'Robin', at } },
    onChange: () => {},
  },
};

export const Approved = {};

export const Declined = {
  args: { ask: { ...PERMISSION, state: 'answered', answer: { choice: 'deny', by: 'Robin', at } } },
};

export const AnsweredInWords = {
  args: {
    ask: {
      ...QUESTION,
      state: 'answered',
      answer: { text: 'Both: before payment, and on the slip.', by: 'Robin', at },
    },
  },
};

export const Withdrawn = { args: { ask: { ...PERMISSION, state: 'withdrawn' } } };

export const NotDecidedYet = { args: { ask: PERMISSION } };
