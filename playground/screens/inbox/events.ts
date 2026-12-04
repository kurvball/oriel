import type { RunEvent } from '@kurvball/oriel/core';

const at = (minute: number, second = 0) =>
  `2026-01-15T11:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}.000Z`;

export const HAND_WRITTEN: RunEvent[] = [
  { type: 'run.started', at: at(10), run: { id: 'search', title: 'Search the order history' } },
  { type: 'run.state', at: at(41), run: 'search', state: 'waiting' },
  {
    type: 'ask.opened',
    at: at(41),
    ask: {
      id: 'search:gate',
      run: 'search',
      from: 'Claude',
      says: 'Phase 2 is ready and reviewed: search finds orders by number, name and date. Four things need a person to check, about five minutes.',
      choices: [
        { id: 'try', label: 'Try it', intent: 'approve' },
        { id: 'back', label: 'Send it back', intent: 'decline' },
      ],
      waiting: 'blocked',
    },
  },
  { type: 'run.started', at: at(20), run: { id: 'drafts', title: 'Keep unsent drafts' } },
  {
    type: 'ask.opened',
    at: at(32),
    ask: {
      id: 'drafts:keep',
      run: 'drafts',
      from: 'Claude',
      says: 'I am keeping drafts for 30 days, as most mail apps do. I go ahead with that unless you say otherwise.',
      choices: [
        { id: 'keep', label: 'Keep 30 days', intent: 'approve' },
        { id: 'week', label: 'Keep a week' },
      ],
      other: true,
      waiting: 'going-ahead',
    },
  },
  { type: 'run.started', at: at(5), run: { id: 'colours', title: 'Tidy the colour tokens' } },
  { type: 'run.state', at: at(38), run: 'colours', state: 'done' },
  {
    type: 'ask.opened',
    at: at(38),
    ask: {
      id: 'colours:next',
      run: 'colours',
      from: 'Claude',
      says: 'The tokens are tidy. A dark theme for the print view would be a small next step, whenever you want it.',
      choices: [
        { id: 'start', label: 'Start it' },
        { id: 'later', label: 'Not now', intent: 'decline' },
      ],
      waiting: 'your-call',
    },
  },
];
