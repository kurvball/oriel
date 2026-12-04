import { Differences } from './Differences.tsx';

export default {
  title: 'Oriel/Differences',
  component: Differences,
  args: {
    rows: [
      { path: 'light tree line 4', base: 'button "Pay"', head: 'button "Pay now"' },
      { path: '$.items[*].price', base: '12.50', head: '12.5', count: 3 },
      { path: 'weekly.csv column 3 "price"', base: null, head: '9.99' },
      { path: 'status', base: '200', head: null },
    ],
    setAside: '19 ids, times and opaque values were set aside.',
  },
};

export const Rows = {};

export const OneRow = { args: { rows: [{ path: 'status', base: '200', head: '404' }], setAside: undefined } };

export const None = { args: { rows: [] } };
