import type { PlanPhase } from './PhasePlan.tsx';
import { PhasePlan } from './PhasePlan.tsx';

const first: PlanPhase = {
  id: 'p1',
  title: 'Results load fast',
  about:
    'A search answers in under a second, even with a thousand results, by loading them a page at a time.',
  state: 'merged',
  status: 'Merged in #41 · both tries work',
  record: 'You gave the OK at 9:12 · merged in #41',
  items: [
    {
      id: 'i1',
      title: 'Pages of results',
      about: 'Twenty results at a time, the rest as you scroll.',
      state: 'done',
    },
    {
      id: 'i2',
      title: 'A count that says how many',
      about: 'The count shows before the results.',
      state: 'done',
    },
  ],
  tries: [
    { title: 'Search for “lamp” and scroll to the end', works: true, said: 'you, at 10:02' },
    { title: 'Search for something with no results', works: true, said: 'you, at 10:04' },
  ],
};

const second: PlanPhase = {
  id: 'p2',
  title: 'Save a search',
  about: 'A person keeps a search with a name, and finds it again in the side list.',
  state: 'building',
  status: 'Being built · 1 of 3 items done',
  items: [
    { id: 'i1', title: 'A Save button by the search box', about: 'It asks for a name.', state: 'done' },
    {
      id: 'i2',
      title: 'Saved searches in the side list',
      about: 'Newest first, each with its name.',
      state: 'building',
      who: 'A member builds it · round 1',
    },
    { id: 'i3', title: 'Rename and remove', about: 'From the row’s menu.', state: 'planned' },
  ],
  tries: [{ title: 'Save a search, then open it from the side list' }, { title: 'Rename a saved search' }],
};

const third: PlanPhase = {
  id: 'p3',
  title: 'Alerts for a saved search',
  about: 'An email when a saved search finds something new.',
  state: 'later',
  status: 'Planned once phase 2 is in',
};

export default {
  title: 'Oriel/PhasePlan',
  component: PhasePlan,
  args: {
    title: 'Saved searches',
    status: 'Phase 2 of 3 · being built',
    attention: 'running',
    phases: [first, second, third],
    onOpenChange: () => undefined,
    onAsk: () => undefined,
  },
};

export const Building = {};

export const Waiting = {
  args: {
    status: 'Phase 2 of 3 · its plan waits for your OK',
    attention: 'needs',
    phases: [
      first,
      {
        ...second,
        state: 'waiting',
        status: 'Its plan waits for your OK',
        callout: 'Your OK is in the banner. Ask about any item first, if you like.',
        items: [
          {
            id: 'i1',
            title: 'A Save button by the search box',
            about: 'It asks for a name.',
            state: 'planned',
          },
          {
            id: 'i2',
            title: 'Saved searches in the side list',
            about: 'Newest first, each with its name.',
            state: 'planned',
            change: 'changed',
          },
          {
            id: 'i4',
            title: 'A limit of fifty',
            about: 'Past fifty, the oldest goes.',
            state: 'planned',
            change: 'new',
          },
        ],
      },
      third,
    ],
  },
};

export const ReadyToTry = {
  args: {
    status: 'Phase 2 of 3 · ready to try',
    attention: 'needs',
    phases: [
      first,
      {
        ...second,
        state: 'ready',
        status: 'You said 1 of 2 work · try the rest',
        items: second.items?.map((item) => ({ ...item, state: 'done' as const, who: undefined })),
        tries: [
          { title: 'Save a search, then open it from the side list', works: true, said: 'you, at 11:20' },
          { title: 'Rename a saved search', works: null },
        ],
      },
      third,
    ],
  },
};

export const Stopped = {
  args: {
    status: 'Phase 2 of 3 · stopped',
    attention: 'needs',
    phases: [
      first,
      {
        ...second,
        state: 'stopped',
        status: 'Its change waits for your OK',
        items: [
          { id: 'i1', title: 'A Save button by the search box', state: 'done' },
          {
            id: 'i2',
            title: 'Saved searches in the side list',
            state: 'stopped',
            who: 'Sent back three times: the list loses its order on reload',
          },
        ],
      },
      third,
    ],
  },
};

export const Done = {
  args: {
    status: 'Done · all 2 phases merged',
    attention: 'none',
    phases: [
      first,
      {
        ...first,
        id: 'p2',
        title: 'Save a search',
        about: 'A person keeps a search with a name, and finds it again in the side list.',
        status: 'Merged in #44 · both tries work',
        record: 'A teammate gave the OK at 14:30 · merged in #44',
        items: second.items?.map((item) => ({ ...item, state: 'done' as const, who: undefined })),
        tries: [
          {
            title: 'Save a search, then open it from the side list',
            works: true,
            said: 'a teammate, at 15:02',
          },
          { title: 'Rename a saved search', works: true, said: 'you, at 15:10' },
        ],
      },
    ],
  },
};

export const AllOpen = {
  args: { open: ['p1', 'p2', 'p3'] },
};

export const NoPlanYet = {
  args: { status: undefined, phases: [] },
};

export const Loading = {
  args: { status: undefined, phases: [], loading: true },
};
