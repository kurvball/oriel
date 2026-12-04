import { ago, NOW, step, STEPS } from '../../../test/fixtures/stories.ts';
import { Steps } from './Steps.tsx';

const running = [...STEPS.slice(0, 4), step('s5', 'edit', 'Editing apps/web/basket/total.ts', 12)];

export default {
  title: 'Oriel/Steps',
  component: Steps,
  args: { steps: STEPS, now: NOW, started: ago(63), ended: ago(0) },
};

export const Running = { args: { steps: running, working: true, ended: undefined, onStop: () => {} } };

export const Folded = {};

export const Expanded = { args: { folded: false, open: ['s4'] } };

export const FailedStep = {
  args: {
    folded: false,
    steps: [
      STEPS[0],
      STEPS[1],
      { ...STEPS[3]!, state: 'failed', detail: 'error: the test runner timed out after 30s' },
    ],
  },
};

export const RefusedStep = {
  args: {
    folded: false,
    steps: [STEPS[0], step('s9', 'command', 'Ran rm -rf dist build', 20, 18, { state: 'refused' })],
  },
};

export const QuietRunning = {
  args: {
    depth: 'quiet',
    working: true,
    steps: running,
    ended: undefined,
    activity: 'Checking your sources…',
    onStop: () => {},
  },
};

export const QuietDone = { args: { depth: 'quiet' } };
