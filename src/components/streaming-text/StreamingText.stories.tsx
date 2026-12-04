import { StreamingText } from './StreamingText.tsx';

export default {
  title: 'Oriel/StreamingText',
  component: StreamingText,
  args: { text: '', streaming: true, paced: false },
};

export const Waiting = {};

export const Streaming = {
  args: { text: "The total subtracts a coupon's amount even when the coupon is a" },
};

export const Settled = {
  args: {
    streaming: false,
    text: "The total subtracts a coupon's amount even when the coupon is a percentage.",
  },
};
