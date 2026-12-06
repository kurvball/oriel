import { TextDiff } from './TextDiff.tsx';

const TREE = [
  '- banner:',
  '  - link "Shop"',
  '  - navigation:',
  '    - link "Basket"',
  '    - link "Account"',
  '- main:',
  '  - heading "Checkout" [level=1]',
  '  - list "Basket":',
  '    - listitem: Wool socks, 12.50',
  '    - listitem: Linen shirt, 48.00',
  '  - group "Delivery":',
  '    - radio "Standard" [checked]',
  '    - radio "Next day"',
  '  - button "Pay"',
  '- contentinfo:',
  '  - link "Help"',
].join('\n');

const CHANGED = TREE.replace('  - button "Pay"', '  - button "Pay now"').replace(
  '    - listitem: Linen shirt, 48.00',
  '    - listitem: Linen shirt, 48.00\n    - listitem: Wool hat, 18.00',
);

export default {
  title: 'Oriel/TextDiff',
  component: TextDiff,
  args: { base: TREE, head: CHANGED },
};

export const Changed = {};

export const AllContext = { args: { context: 20 } };

export const Same = { args: { head: TREE } };

export const NotOnTheBase = { args: { base: null } };

export const NotOnTheHead = { args: { head: null } };

export const Split = { args: { layout: 'split' } };

export const SplitNotOnTheBase = { args: { layout: 'split', base: null } };

export const SplitNotOnTheHead = { args: { layout: 'split', head: null } };

export const SplitRemoved = {
  args: { layout: 'split', head: TREE.replace('    - radio "Next day"\n', '') },
};
