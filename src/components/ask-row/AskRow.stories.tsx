import { ask, NOW, PERMISSION, QUESTION } from '../../../test/fixtures/stories.ts';
import { AskRow } from './AskRow.tsx';

export default {
  title: 'Oriel/AskRow',
  component: AskRow,
  args: {
    ask: PERMISSION,
    run: 'Clean up the build folders',
    now: NOW,
    onOpen: () => {},
    onAnswer: () => {},
  },
};

export const Blocked = {};

export const GoingAhead = { args: { ask: QUESTION, run: 'Fix the basket total' } };

export const YourCall = {
  args: {
    ask: ask('notes', { waiting: 'your-call', says: 'The release notes are ready for a read.' }),
    run: 'Release notes for 2.4',
  },
};

export const Answered = {
  args: {
    ask: {
      ...PERMISSION,
      state: 'answered',
      answer: { choice: 'allow', by: 'Robin', at: '2026-01-15T11:59:00Z' },
    },
  },
};

export const Withdrawn = { args: { ask: { ...PERMISSION, state: 'withdrawn' } } };
