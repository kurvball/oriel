import { KeyField } from './KeyField.tsx';

const check = (key: string) =>
  /^(sk_|pk_|rk_)?live_/i.test(key) ? 'This looks like a live key. Only test keys go here.' : undefined;

export default {
  title: 'Oriel/KeyField',
  component: KeyField,
  args: {
    name: 'Payments test key',
    part: 'the checkout service',
    variable: 'PAYMENTS_TEST_KEY',
    where: 'In the payments dashboard, under Developers, then API keys, with test mode on.',
    kept: 'Kept in this computer’s key store, and given only to the checkout service when it starts.',
    check,
    onSave: () => undefined,
    onCancel: () => undefined,
  },
};

export const Asked = {};

export const Refused = {
  args: { refused: 'The key store is locked. Unlock it, then save the key again.' },
};

export const Plain = {
  args: { part: undefined, variable: undefined, where: undefined, kept: undefined, onCancel: undefined },
};
