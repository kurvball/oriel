import { OrielButton } from '../../primitives/OrielButton.tsx';
import { TryFrame } from './TryFrame.tsx';

const page = <p>The checkout page, as the head serves it: two items, and a field for a promo code.</p>;

export default {
  title: 'Oriel/TryFrame',
  component: TryFrame,
  args: {
    name: 'A guest checks out',
    kind: 'flow',
    mode: 'head',
    address: 'http://127.0.0.1:4173/checkout',
    onModeChange: () => undefined,
    onBack: () => undefined,
    onForward: () => undefined,
    onReload: () => undefined,
    canGoForward: false,
    children: page,
  },
};

export const Page = {};

export const WithTools = {
  args: {
    tools: (
      <OrielButton slot="try-tool" look="quiet">
        Test inbox
      </OrielButton>
    ),
  },
};

export const WhatChanged = {
  args: {
    modes: ['base', 'head', 'diff'],
    mode: 'diff',
    children: <p>The pay button now reads Pay now, and the basket lists a wool hat.</p>,
  },
};

export const NewOnTheHead = {
  args: { unavailable: { base: 'Not on the base: this scenario is new.' } },
};

export const Loading = { args: { loading: true } };

export const Call = {
  args: {
    name: 'A guest’s order through the API',
    kind: 'call',
    address: 'POST /orders',
    onBack: undefined,
    onForward: undefined,
    onReload: undefined,
    children: <p>The request and what the head answered.</p>,
  },
};

export const GoneFromTheHead = {
  args: {
    canGoBack: false,
    unavailable: { head: 'Not on the head: this change removes the scenario.' },
    children: <p>The checkout page, as the base serves it.</p>,
  },
};

export const File = {
  args: {
    name: 'The March totals',
    kind: 'file',
    address: 'node scripts/totals.ts orders-march.csv',
    onBack: undefined,
    onForward: undefined,
    onReload: undefined,
    children: <p>What the job wrote on the head.</p>,
  },
};

export const Piece = {
  args: {
    name: 'The pay button',
    kind: 'piece',
    modes: ['head'],
    address: 'PayButton',
    onBack: undefined,
    onForward: undefined,
    children: <p>The pay button, on its own.</p>,
  },
};
