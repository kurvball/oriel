import { AlertMark, ForwardMark } from '../../primitives/icons.tsx';
import type { InboxNeed } from './NeedsInbox.tsx';
import { NeedsInbox } from './NeedsInbox.tsx';

const stopped: InboxNeed = {
  id: 'fix-cart',
  ask: 'Answer Member 2',
  weight: 'stopped',
  session: 'Fix: the cart forgets its items',
  icon: <AlertMark />,
  project: 'Corner shop',
  why: 'Member 2 can’t tell which cart wins after a sign-in',
  cost: 'The fix waits on it',
  since: '2026-01-15T08:40:00Z',
  waited: 'since 8:40',
  goes: 'Open',
};

const held: InboxNeed = {
  id: 'checkout',
  ask: 'OK phase 2’s plan',
  weight: 'held',
  session: 'Checkout path',
  icon: <ForwardMark />,
  project: 'Corner shop',
  why: 'Its plan is written',
  cost: 'Phases 2 and 3 wait on it',
  since: '2026-01-15T09:12:00Z',
  waited: 'since 9:12',
  goes: 'Open',
};

const tryIt: InboxNeed = {
  id: 'search',
  ask: 'Try phase 1',
  weight: 'held',
  session: 'Search as you type',
  project: 'Garden journal',
  why: 'Phase 1 is built',
  cost: 'It merges once you say it works',
  since: '2026-01-15T07:55:00Z',
  waited: 'since 7:55',
  goes: 'The try',
};

const ahead: InboxNeed = {
  id: 'layout',
  ask: 'Check the lead’s pick: one column on phones',
  weight: 'ahead',
  session: 'Spike: a calmer product page',
  project: 'Corner shop',
  why: 'The lead picked it to keep going',
  cost: 'Cheap to change now, dearer once built on',
  since: '2026-01-15T09:30:00Z',
  waited: 'since 9:30',
  goes: 'Open',
};

export default {
  title: 'Oriel/NeedsInbox',
  component: NeedsInbox,
  args: {
    needs: [ahead, held, stopped, tryIt],
    onFollow: () => undefined,
  },
};

export const Waiting = {};

export const OneSession = {
  args: { needs: [held] },
};

export const OutOfReach = {
  args: {
    needs: [held, { ...stopped, unavailable: 'This session runs on another computer. Open it there.' }],
  },
};

export const ReadOnly = {
  args: {
    onFollow: undefined,
    needs: [
      held,
      { ...stopped, unavailable: 'This session runs on another computer. Open it there.' },
      ahead,
    ],
  },
};

export const InAPane = {
  args: { level: 3, needs: [held, ahead] },
};

export const Plain = {
  args: {
    needs: [
      { id: 'a', ask: 'Add a mail key', weight: 'stopped', session: 'Newsletter sign-up' },
      {
        id: 'b',
        ask: 'Pick a name for the saved lists',
        weight: 'ahead',
        session: 'Saved lists',
        why: 'Two names fit',
      },
    ],
  },
};

export const LongWords = {
  args: {
    needs: [
      {
        ...held,
        ask: 'OK https://example.test/plans/checkout-promo-codes-for-returning-guests/phase-2',
        session: 'feat/checkout-promo-codes-for-returning-guests-with-saved-carts',
        project: 'A project with a rather long name that runs on',
      },
    ],
  },
};

export const NothingNeedsYou = {
  args: { needs: [] },
};
