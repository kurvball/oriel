import { Quote } from './Quote.tsx';

export default {
  title: 'Oriel/Quote',
  component: Quote,
  args: { children: 'The invoice flow never retries: it marks the order unpaid and emails the customer.' },
};

export const Plain = {};

export const WithSource = { args: { source: 'apps/web/checkout/invoice/send.ts' } };

export const FromRun = { args: { source: 'Read the invoice checkout', run: 'invoice', onOpenRun: () => {} } };
