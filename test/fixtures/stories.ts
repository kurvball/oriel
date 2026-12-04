import type { Step, Turn } from '../../src/core/index.ts';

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
