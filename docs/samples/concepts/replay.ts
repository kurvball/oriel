import { replay, type Recording } from '@kurvball/oriel/core';

const recording: Recording = {
  version: 1,
  events: [
    { type: 'run.started', at: '2026-01-15T12:00:00Z', run: { id: 'r1', title: 'Fix the basket total' } },
    {
      type: 'turn.started',
      at: '2026-01-15T12:00:01Z',
      turn: { id: 't1', run: 'r1', speaker: { kind: 'agent', name: 'Claude' } },
    },
    {
      type: 'step.started',
      at: '2026-01-15T12:00:02Z',
      turn: 't1',
      step: { id: 's1', kind: 'read', label: 'Read apps/web/basket/total.ts' },
    },
    { type: 'step.ended', at: '2026-01-15T12:00:03Z', step: 's1', state: 'ok' },
    { type: 'turn.text', at: '2026-01-15T12:00:04Z', turn: 't1', text: 'Found it.', mode: 'append' },
  ],
};

const midway = replay(recording, '2026-01-15T12:00:02Z');
const [turn] = midway.turns;
console.log(turn?.state, turn?.steps[0]?.state, JSON.stringify(turn?.text));
