import type { Ask, Run, Step, Turn } from '../../src/core/index.ts';

export const NOW = Date.parse('2026-01-15T12:00:00Z');
export const ago = (seconds: number): string => new Date(NOW - seconds * 1000).toISOString();

export const step = (id: string, kind: Step['kind'], label: string, from: number, to?: number, more: Partial<Step> = {}): Step => ({
  id,
  kind,
  label,
  state: to === undefined ? 'running' : 'ok',
  started: ago(from),
  ...(to !== undefined && { ended: ago(to) }),
  ...more,
});

export const STEPS: Step[] = [
  step('s1', 'think', 'Thought for 4s', 63, 59),
  step('s2', 'read', 'Read apps/web/basket/total.ts', 59, 57, {
    detail: 'export function total(items, coupon) {\n  return sum(items) - coupon.amount;\n}',
  }),
  step('s3', 'search', 'Searched for “coupon.amount”', 57, 55),
  step('s4', 'command', 'Ran the basket tests', 55, 41, { detail: '1 failed: a 10% coupon takes 10 off, not 10%' }),
  step('s5', 'edit', 'Edited apps/web/basket/total.ts', 41, 30),
  step('s6', 'command', 'Ran the basket tests again', 30, 0, { detail: '3 passed' }),
];

export const REPLY =
  "The total subtracts a coupon's amount even when the coupon is a percentage.\n\nA 10% coupon on a **40.00** basket takes off `10.00` instead of `4.00`. The fix is in `total.ts`:\n\n```ts\nreturn sum(items) - discountOf(coupon, sum(items));\n```";

export const turn = (id: string, more: Partial<Turn>): Turn => ({
  id,
  run: 'r1',
  speaker: { kind: 'agent', name: 'Claude' },
  text: '',
  state: 'done',
  steps: [],
  attachments: [],
  started: ago(63),
  ended: ago(0),
  ...more,
});

export const ASKED = turn('t1', {
  speaker: { kind: 'person', name: 'Robin' },
  text: 'The basket total is wrong when a coupon applies. Can you find out why?',
  started: ago(70),
  ended: ago(70),
});

export const ANSWERED = turn('t2', { text: REPLY, steps: STEPS });


export const run = (id: string, title: string, more: Partial<Run> = {}): Run => ({
  id,
  title,
  state: 'working',
  started: ago(600),
  ...more,
});

export const RUNS: Run[] = [
  run('checkout', 'Compare the two checkouts', { state: 'waiting' }),
  run('coupons', 'Fix the basket total', { state: 'working', started: ago(63) }),
  run('release', 'Release notes for 2.4', { state: 'done', ended: ago(30) }),
  run('cleanup', 'Clean up the build folders', { state: 'failed', ended: ago(120) }),
];

export const ask = (id: string, more: Partial<Ask>): Ask => ({
  id,
  run: 'checkout',
  from: 'Claude',
  says: 'Both checkouts are compared. The card flow retries twice and the invoice flow never does. Shall I make the invoice flow retry too?',
  choices: [
    { id: 'yes', label: 'Make it retry', intent: 'approve' },
    { id: 'no', label: 'Leave it', intent: 'decline' },
  ],
  waiting: 'blocked',
  state: 'open',
  asked: ago(720),
  ...more,
});

export const PERMISSION = ask('permission', {
  run: 'cleanup',
  says: 'I want to remove the old build folders before the push. Nothing in them is tracked.',
  command: 'rm -rf dist build .cache',
  risk: 'Removes three folders for good.',
  choices: [
    { id: 'allow', label: 'Allow', intent: 'approve' },
    { id: 'deny', label: 'Deny', intent: 'decline' },
  ],
  asked: ago(360),
});

export const QUESTION = ask('question', {
  run: 'coupons',
  says: 'Where should the gift message go? The basket page shows it before payment; the thank-you page after.',
  choices: [
    { id: '1', label: 'On the basket page' },
    { id: '2', label: 'After payment' },
  ],
  other: true,
  waiting: 'going-ahead',
  asked: ago(7800),
});

export const ASKS: Ask[] = [
  ask('retry', {}),
  PERMISSION,
  QUESTION,
  ask('notes', {
    run: 'release',
    says: 'The release notes are ready for a read whenever you have a minute.',
    choices: [{ id: 'read', label: 'Read them' }],
    waiting: 'your-call',
    asked: ago(10_800),
  }),
];
