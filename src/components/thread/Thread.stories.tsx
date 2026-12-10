import type { Turn as TurnData } from '../../core/index.ts';
import { ANSWERED, ASKED, NOW, STEPS, turn } from '../../../test/fixtures/stories.ts';
import { PhaseJoint } from '../phase-joint/index.ts';
import { ThreadCleared } from '../thread-cleared/index.ts';
import { Turn } from '../turn/index.ts';
import { Thread } from './Thread.tsx';

export default {
  title: 'Oriel/Thread',
  component: Thread,
  args: {
    turns: [ASKED, ANSWERED],
    now: NOW,
    locale: 'en-US',
    timeZone: 'UTC',
    paced: false,
    markdown: 'full',
    following: true,
  },
};

const ZONE = { locale: 'en-US', timeZone: 'UTC' };

export const Empty = { args: { turns: [] } };

export const Conversation = {};

export const Streaming = {
  args: {
    turns: [
      ASKED,
      turn('t2', {
        state: 'streaming',
        text: "The total subtracts a coupon's amount",
        steps: STEPS.slice(0, 3),
        ended: undefined,
      }),
    ],
    onStop: () => {},
  },
};

export const AwayFromLatest = { args: { following: false } };

export const Daybook = { args: { look: 'daybook' } };

const robin = { kind: 'person', name: 'Robin' } as const;

const across: TurnData[] = [
  turn('d1', {
    speaker: robin,
    text: 'Plan saved searches for the shop.',
    started: '2026-01-14T15:00:00Z',
    ended: '2026-01-14T15:00:00Z',
  }),
  turn('d2', {
    text: 'Two phases:\n\n1. A Save button by the search box\n2. Saved searches in the side list',
    started: '2026-01-14T15:01:00Z',
    ended: '2026-01-14T15:02:00Z',
  }),
  turn('joint', {
    speaker: { kind: 'system', name: 'Phase 2' },
    started: '2026-01-15T09:00:00Z',
    ended: '2026-01-15T09:00:00Z',
  }),
  turn('cleared', {
    speaker: { kind: 'system', name: 'Cleared' },
    started: '2026-01-15T09:30:00Z',
    ended: '2026-01-15T09:30:00Z',
  }),
  turn('d3', {
    speaker: robin,
    text: 'Keep the newest first.',
    started: '2026-01-15T10:00:00Z',
    ended: '2026-01-15T10:00:00Z',
  }),
  turn('d4', {
    text: 'The side list now keeps the newest search first, and keeps that order on reload.',
    started: '2026-01-15T10:01:00Z',
    ended: '2026-01-15T10:03:00Z',
  }),
];

function drawn(each: TurnData) {
  if (each.id === 'joint')
    return (
      <PhaseJoint
        phase={2}
        title="Saved searches in the side list"
        at={each.started}
        fresh
        onNotes={() => undefined}
        {...ZONE}
      />
    );
  if (each.id === 'cleared')
    return (
      <ThreadCleared at={each.started} who="Claude" revealed onRevealedChange={() => undefined} {...ZONE} />
    );
  return (
    <Turn
      turn={each}
      look="daybook"
      markdown="full"
      paced={false}
      now={NOW}
      {...ZONE}
      quote={each.id === 'd3' ? 'Saved searches in the side list' : undefined}
    />
  );
}

export const DaybookAcrossDays = { args: { look: 'daybook', turns: across, renderTurn: drawn } };
