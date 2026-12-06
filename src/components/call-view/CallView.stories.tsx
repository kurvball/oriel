import { OrielButton } from '../../primitives/OrielButton.tsx';
import { CallView } from './CallView.tsx';

const request =
  'POST http://127.0.0.1:4173/orders\nContent-Type: application/json\n\n{ "item": "wool hat", "count": 1 }';

export default {
  title: 'Oriel/CallView',
  component: CallView,
  args: {
    side: 'head',
    request,
    answer: {
      status: 201,
      contentType: 'application/json',
      body: { id: 'order-7', item: 'wool hat', count: 1, total: '24.00' },
      who: 'a guest',
    },
    against: {
      status: 200,
      contentType: 'application/json',
      body: { id: 'order-7', item: 'wool hat', count: 1 },
      who: 'a guest',
    },
  },
};

export const Answered = {};

export const WithTools = {
  args: {
    against: null,
    tools: (
      <OrielButton slot="try-tool" look="primary">
        Send to the head
      </OrielButton>
    ),
  },
};

export const Fails = {
  args: {
    side: 'base',
    answer: { status: 500, contentType: 'text/plain', body: 'Internal error', who: 'a guest' },
    against: null,
    failures: [{ line: 4, text: 'The status', expected: '201', got: '500' }],
  },
};

export const NotRun = { args: { answer: null, against: null } };
