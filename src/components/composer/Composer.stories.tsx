import { AttachmentChip } from '../attachment-chip/index.ts';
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
