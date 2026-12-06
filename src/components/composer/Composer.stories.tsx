import { AttachmentChip } from '../attachment-chip/index.ts';
import { LiveLine } from '../live-line/index.ts';
import { Composer } from './Composer.tsx';

export default {
  title: 'Oriel/Composer',
  component: Composer,
  args: { onSend: () => {}, onQueue: () => {}, onStop: () => {}, onUnqueue: () => {} },
};

export const Empty = {};

export const Draft = { args: { defaultValue: 'Fix it, and add a test for both kinds of coupon.' } };

export const Working = { args: { working: true, defaultValue: 'Also check the fixed coupons.' } };

export const Queued = {
  args: { working: true, queued: ['Also check the fixed coupons.', 'Then open a pull request.'] },
};

export const WithAttachments = {
  args: {
    defaultValue: 'The totals look wrong in these.',
    attachments: (
      <>
        <AttachmentChip name="basket-before.png" kind="image" size={184_320} onRemove={() => {}} />
        <AttachmentChip
          name="coupons.csv"
          size={2_048}
          state="uploading"
          progress={0.4}
          onRemove={() => {}}
        />
      </>
    ),
  },
};

export const Unavailable = {
  args: {
    defaultValue: 'Fix it.',
    unavailable: "You're offline. Your message is kept, and sends when you reconnect.",
  },
};

const commands = [
  { name: 'review', does: 'Review the changes so far', group: 'Work' },
  { name: 'plan', does: 'Write a plan before changing anything', group: 'Work' },
  { name: 'test', does: 'Run the tests and report what fails', group: 'Work' },
  { name: 'compact', does: 'Shorten the conversation to save room', group: 'Session' },
  { name: 'rename', does: 'Give this session a new name', group: 'Session' },
];

export const Commands = { args: { commands, defaultValue: '/re' } };

export const NoCommand = { args: { commands, defaultValue: '/deploy' } };

export const Reply = {
  args: {
    reply: 'The second agent asks to call the live price service from its tests',
    onUnreply: () => {},
    defaultValue: 'Allow it, but only against the test account.',
  },
};

export const AddMenu = {
  args: {
    add: [
      { id: 'files', label: 'Add files', onSelect: () => {} },
      { id: 'screenshot', label: 'Take a screenshot', onSelect: () => {} },
    ],
  },
};

export const Live = {
  args: {
    working: true,
    live: (
      <LiveLine
        activity="Running the tests"
        started="2026-01-15T11:59:12Z"
        now={Date.parse('2026-01-15T12:00:00Z')}
      />
    ),
  },
};
