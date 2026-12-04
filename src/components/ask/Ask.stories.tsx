import { ask, NOW, PERMISSION, QUESTION } from '../../../test/fixtures/stories.ts';
import { Ask } from './Ask.tsx';

export default {
  title: 'Oriel/Ask',
  component: Ask,
  args: { ask: ask('retry', {}), now: NOW, onAnswer: () => {} },
};

export const Approval = {};

export const Choices = { args: { ask: { ...QUESTION, waiting: 'blocked' } } };

export const WithCommand = { args: { ask: { ...PERMISSION, risk: undefined } } };

export const WithRisk = { args: { ask: PERMISSION } };

export const GoingAhead = { args: { ask: QUESTION } };

export const SomethingElse = { args: { ask: QUESTION, otherOpen: true } };

export const Answered = {
  args: {
    ask: { ...QUESTION, state: 'answered', answer: { choice: '1', by: 'Robin', at: '2026-01-15T11:59:00Z' } },
  },
};

export const Withdrawn = { args: { ask: { ...PERMISSION, state: 'withdrawn' } } };
