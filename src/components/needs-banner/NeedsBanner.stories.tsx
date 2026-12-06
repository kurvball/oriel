import { ReplyMark } from '../../primitives/icons.tsx';
import { Markdown } from '../markdown/index.ts';
import { NeedsBanner, type Need } from './NeedsBanner.tsx';

const plan: Need = {
  id: 'plan',
  ask: 'Approve step 2’s plan',
  why: 'Step 2’s plan needs your approval',
  cost: 'Nothing moves until then',
  actions: [
    { id: 'review', label: 'Review the plan', does: 'open' },
    { id: 'approve', label: 'Approve it as it is', does: 'answer' },
    { id: 'change', label: 'Change it', does: 'tell' },
    { id: 'later', label: 'Remind me in an hour', does: 'later' },
  ],
};

const tool: Need = {
  id: 'tool',
  ask: 'Answer the second agent',
  why: 'The second agent asks to call the live price service from its tests',
  cost: 'The price field waits until then',
  actions: [
    { id: 'allow', label: 'Allow it', does: 'answer' },
    { id: 'deny', label: 'Deny it', does: 'answer' },
    { id: 'tell', label: 'Say what instead', does: 'tell' },
  ],
};

const split: Need = {
  id: 'split',
  ask: 'Keep step 3 split in two',
  why: 'The agent split step 3: the reminder first, then the report',
  cost: 'Goes ahead tomorrow at 9:00 unless you say',
  actions: [
    { id: 'keep', label: 'Keep it', does: 'answer' },
    { id: 'change', label: 'Change it', does: 'tell' },
  ],
};

const teammate: Need = {
  id: 'ask-owner',
  ask: 'Say whether guest orders join accounts',
  why: 'The agent asked the product owner',
  cost: 'Step 2 goes on without it',
  for: { name: 'Robin', role: 'product owner' },
  actions: [{ id: 'remind', label: 'Remind Robin', does: 'own' }],
};

const summary =
  'Start with **step 2’s plan**: the agents can’t begin until you approve it. The second agent’s question about the [live price service](# "Free, and already used for quotes elsewhere in the shop.") can wait for it. The split in step 3 goes ahead tomorrow unless you say otherwise.';

export default {
  title: 'Oriel/NeedsBanner',
  component: NeedsBanner,
  args: { needs: [plan, tool, split], onAct: () => {}, onQuote: () => {}, onBringBack: () => {} },
};

export const Several = {};

export const Open = { args: { defaultOpen: true, summary: <Markdown text={summary} /> } };

export const One = { args: { needs: [plan], summary: <Markdown text={summary} /> } };

export const Rewriting = { args: { defaultOpen: true, rewriting: true } };

export const ForATeammate = { args: { needs: [split, teammate], defaultOpen: true } };

export const SetAside = {
  args: { needs: [plan], aside: [{ need: tool, back: '15:40' }], defaultOpen: true },
};

export const JustClosed = {
  args: {
    needs: [tool, split],
    closed: { text: 'You approved step 2’s plan', next: 'The agents start on it · at 14:37' },
  },
};

export const AllClear = { args: { needs: [], cleared: true, carriesOn: 'The agents go on with step 2' } };

export const Unavailable = { args: { unavailable: 'Can’t connect', onRetry: () => {} } };

export const Marked = { args: { marked: 'split' } };

export const Retrying = { args: { unavailable: 'Can’t connect', onRetry: () => {}, retrying: true } };

export const IconAction = {
  args: {
    needs: [
      {
        ...tool,
        actions: [
          {
            id: 'tell',
            label: 'Say what the second agent should do',
            does: 'tell',
            icon: <ReplyMark />,
            shown: 'Tell',
          },
          ...tool.actions.slice(0, 2),
        ],
      },
    ],
  },
};

export const OnlySetAside = { args: { needs: [split], aside: [{ need: tool, back: '15:40' }] } };

export const ClosedAllClear = {
  args: {
    needs: [],
    cleared: true,
    closed: { text: 'You approved step 2’s plan', next: 'The agents start on it · at 14:37' },
  },
};
