import { AttachmentChip } from './AttachmentChip.tsx';

export default {
  title: 'Oriel/AttachmentChip',
  component: AttachmentChip,
  args: { name: 'coupons.csv', size: 2_048, onRemove: () => {} },
};

export const Ready = {};

export const Uploading = { args: { state: 'uploading', progress: 0.4 } };

export const Failed = { args: { state: 'failed', onRetry: () => {} } };

export const Image = {
  args: { name: 'basket-before.png', kind: 'image', size: 184_320, src: '/figures/basket.svg' },
};
