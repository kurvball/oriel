import { ANSWERED, ago, ASKED, NOW, step, STEPS, turn } from '../../../test/fixtures/stories.ts';
import { Turn } from './Turn.tsx';

export default {
  title: 'Oriel/Turn',
  component: Turn,
  args: { turn: ANSWERED, now: NOW, locale: 'en-US', timeZone: 'UTC', paced: false, markdown: 'full' },
};

export const Person = { args: { turn: ASKED } };

export const Agent = {};

export const Streaming = {
  args: {
    turn: turn('t3', {
      state: 'streaming',
      text: "The total subtracts a coupon's amount even when",
      steps: STEPS.slice(0, 4),
      ended: undefined,
    }),
    onStop: () => {},
  },
};

export const Stopped = {
  args: {
    turn: turn('t4', {
      state: 'stopped',
      text: 'The push failed: the remote has work this branch',
      steps: STEPS.slice(0, 2),
    }),
  },
};

export const Failed = {
  args: { turn: turn('t5', { state: 'failed', text: '', steps: [{ ...STEPS[3]!, state: 'failed' }] }) },
};

export const Teammate = {
  args: {
    turn: turn('t6', {
      speaker: { kind: 'teammate', name: 'Ada' },
      text: 'I checked the fixed coupons too: they were already right.',
      started: ago(5),
      ended: ago(5),
    }),
  },
};

export const System = {
  args: {
    turn: turn('t7', {
      speaker: { kind: 'system', name: 'Session' },
      text: 'The session moved to a new branch, `fix/coupons`.',
    }),
  },
};

export const WithSteps = {
  args: {
    turn: turn('t8', { text: 'Both checks pass.', steps: [step('s1', 'command', 'Ran pnpm test', 20, 2)] }),
  },
};

export const WithAttachments = {
  args: {
    turn: {
      ...ASKED,
      text: 'The totals look wrong in these two screenshots.',
      attachments: [
        { id: 'a1', name: 'basket-before.png', kind: 'image', size: 184_320 },
        { id: 'a2', name: 'coupons.csv', kind: 'file', size: 2_048 },
      ],
    },
  },
};

export const Quoted = {
  args: { turn: ASKED, quote: 'The total subtracts a coupon’s amount' },
};

export const Daybook = { args: { look: 'daybook' } };

export const DaybookCopied = { args: { look: 'daybook', copyState: 'copied' } };

export const DaybookCopyFailed = { args: { look: 'daybook', copyState: 'failed' } };

export const DaybookPerson = {
  args: { look: 'daybook', turn: ASKED, quote: 'The total subtracts a coupon’s amount' },
};

export const DaybookTeammate = {
  args: {
    look: 'daybook',
    turn: turn('t9', {
      speaker: { kind: 'teammate', name: 'Ada' },
      text: 'I checked the fixed coupons too: they were already right.',
      started: ago(5),
      ended: ago(5),
    }),
  },
};

export const DaybookStreaming = {
  args: {
    look: 'daybook',
    turn: turn('t10', {
      state: 'streaming',
      text: "The total subtracts a coupon's amount even when",
      ended: undefined,
    }),
  },
};

export const DaybookStopped = {
  args: {
    look: 'daybook',
    turn: turn('t11', {
      state: 'stopped',
      text: 'The push failed: the remote has work this branch',
      steps: STEPS.slice(0, 2),
    }),
  },
};

export const DaybookFailed = {
  args: {
    look: 'daybook',
    turn: turn('t12', { state: 'failed', text: '', steps: [{ ...STEPS[3]!, state: 'failed' }] }),
  },
};
