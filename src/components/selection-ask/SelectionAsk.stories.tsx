import { SelectionAsk } from './SelectionAsk.tsx';

const TEXT =
  'The card flow retries twice, then shows the payment form again with the error. The invoice flow never retries.';

export default {
  title: 'Oriel/SelectionAsk',
  component: SelectionAsk,
  args: { onAsk: () => {}, selection: null },
  render: (args: Record<string, unknown>) => (
    <SelectionAsk {...(args as { onAsk: () => void })}>
      <p>{TEXT}</p>
    </SelectionAsk>
  ),
};

export const Closed = {};

export const Selecting = { args: { selection: undefined } };

export const Open = {
  args: {
    selection: {
      text: 'The invoice flow never retries.',
      rect: { top: 120, left: 240, width: 220, height: 20 },
    },
  },
};
