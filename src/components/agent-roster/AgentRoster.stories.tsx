import type { RosterAgent } from './AgentRoster.tsx';
import { AgentRoster } from './AgentRoster.tsx';

const lead: RosterAgent = {
  id: 'lead',
  name: 'The lead',
  role: 'Plans and reviews',
  model: 'large-model',
  does: 'Plans, reviews each item, and answers you',
  now: 'Reviews each item as it comes back',
  state: 'working',
};

const first: RosterAgent = {
  id: 'one',
  name: 'Member 1',
  model: 'small-model',
  does: '2 items in phase 2',
  now: 'Saved searches in the side list',
  state: 'working',
  work: [
    {
      id: 'save',
      title: 'A Save button by the search box',
      state: 'done',
      rounds: [{ outcome: 'passed', said: 'It asks for a name, and keeps the search.' }],
    },
    {
      id: 'list',
      title: 'Saved searches in the side list',
      state: 'building',
      rounds: [
        { outcome: 'back', said: 'The list lost its order on reload: keep the newest first.' },
        { outcome: 'now', said: 'Building it again.' },
      ],
    },
  ],
};

const reviewer: RosterAgent = {
  id: 'reviewer',
  name: 'The reviewer',
  model: 'large-model',
  does: 'Checks a built phase against what you asked, before your try',
  now: 'Checks the phase once every item has passed',
  state: 'waiting',
};

export default {
  title: 'Oriel/AgentRoster',
  component: AgentRoster,
  args: {
    agents: [lead, first, reviewer],
    limit: 3,
    onOpenChange: () => undefined,
  },
};

export const Working = {};

export const RoundsOpen = {
  args: { open: ['one'] },
};

export const OutOfRounds = {
  args: {
    open: ['one'],
    agents: [
      { ...lead, now: 'Waits for your OK on its change to phase 2', state: 'waiting' },
      {
        ...first,
        now: 'Stopped: out of rounds on its item',
        state: 'stopped',
        work: [
          first.work?.[0],
          {
            id: 'rename',
            title: 'Rename a saved search',
            state: 'stopped',
            rounds: [
              { outcome: 'back', said: 'Renaming drops the search’s filters.' },
              { outcome: 'back', said: 'Still drops them: the filters belong to another item.' },
              { outcome: 'stopped', said: 'Out of rounds. It can’t pass until the filters move first.' },
            ],
          },
        ].filter((each) => each !== undefined),
      },
    ],
  },
};

export const EveryState = {
  args: {
    open: ['one', 'two'],
    level: 2,
    agents: [
      { ...lead, now: 'Wrote the report', state: 'done' },
      {
        ...first,
        now: 'Its last item couldn’t start',
        state: 'failed',
        work: [
          { id: 'a', title: 'Saved searches in the side list', state: 'planned' },
          { id: 'b', title: 'Rename and remove', state: 'waits' },
        ],
      },
      {
        id: 'two',
        name: 'Member 2',
        model: 'small-model-with-a-very-long-name-that-does-not-break-anywhere-on-its-own',
        state: 'done',
        now: 'Done: 1 item passed',
        work: [{ id: 'c', title: 'A limit of fifty', state: 'done' }],
      },
    ],
  },
};

const Sign = ({ points }: { points: string }) => (
  <svg viewBox="0 0 12 12" width="12" height="12" focusable="false">
    <polygon points={points} fill="currentColor" />
  </svg>
);

export const MarksAndPhases = {
  args: {
    open: ['one'],
    agents: [
      { ...lead, mark: <Sign points="6,1 11,11 1,11" />, where: 'shop' },
      {
        ...first,
        mark: <Sign points="1,1 11,1 11,11 1,11" />,
        where: 'shop-api',
        work: [
          {
            id: 'save',
            title: 'A Save button by the search box',
            phase: 1,
            state: 'done',
            rounds: [{ outcome: 'passed', said: 'It asks for a name, and keeps the search.' }],
          },
          { id: 'list', title: 'Saved searches in the side list', phase: 2, state: 'waits' },
        ],
      },
      { ...reviewer, mark: <Sign points="6,1 11,6 6,11 1,6" /> },
    ],
  },
};

export const LeadAlone = {
  args: { agents: [{ ...lead, now: 'Reads the project, and writes the plan' }], limit: undefined },
};

export const NoAgents = {
  args: { agents: [] },
};
