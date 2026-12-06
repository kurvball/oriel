import { TryFailures } from './TryFailures.tsx';

export default {
  title: 'Oriel/TryFailures',
  component: TryFailures,
  args: {
    failures: [
      { line: 4, text: 'The status', expected: '201', got: '500' },
      { step: 2, text: 'The basket lists a wool hat', expected: null, got: null },
    ],
  },
};

export const Fails = {};

export const DidntRun = {
  args: { failures: [], broke: { step: 'start the app', says: 'port 4173 is in use' } },
};
