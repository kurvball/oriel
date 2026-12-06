import { FileView } from './FileView.tsx';

export default {
  title: 'Oriel/FileView',
  component: FileView,
  args: {
    side: 'head',
    input: <code>orders-march.csv</code>,
    outputs: [
      {
        file: 'totals.csv',
        layout: 'rows',
        columns: ['customer', 'orders', 'total'],
        rows: [
          ['Ada Park', '3', '72.00'],
          ['Ben Ruiz', '1', '24.00'],
          ['Cy Moreau', '2', '41.50'],
        ],
      },
    ],
    against: [
      {
        file: 'totals.csv',
        layout: 'rows',
        columns: ['customer', 'orders', 'total'],
        rows: [
          ['Ada Park', '3', '70.00'],
          ['Ben Ruiz', '1', '24.00'],
        ],
      },
    ],
  },
};

export const Rows = {};

export const Lines = {
  args: {
    outputs: [
      { file: 'report.txt', layout: 'lines', lines: ['March', '3 customers', '137.50 in all'] },
      { file: 'summary.json', layout: 'json', json: { customers: 3, total: '137.50' } },
    ],
    against: [
      { file: 'report.txt', layout: 'lines', lines: ['March', '2 customers', '94.00 in all'] },
      { file: 'summary.json', layout: 'json', json: { customers: 2, total: '94.00' } },
    ],
  },
};

export const NotWritten = {
  args: {
    side: 'base',
    against: null,
    outputs: [
      { file: 'totals.csv', layout: 'missing' },
      { file: 'debug.log', layout: 'skip' },
    ],
    failures: [{ text: 'totals.csv is written', expected: 'a file', got: null }],
  },
};

export const NotRun = { args: { outputs: null, against: null } };
