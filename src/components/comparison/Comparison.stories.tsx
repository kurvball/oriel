import { Comparison } from './Comparison.tsx';

const BASE = {
  src: '/figures/checkout-base.svg',
  alt: 'The checkout page with a blue Pay button',
  width: 640,
  height: 400,
  areas: [{ x: 448, y: 312, width: 176, height: 60 }],
};

const HEAD = {
  src: '/figures/checkout-head.svg',
  alt: 'The checkout page with a wider green Pay button',
  width: 640,
  height: 400,
  areas: [{ x: 368, y: 312, width: 256, height: 60, label: 'The Pay button' }],
};

const TALL = {
  src: '/figures/checkout-head-tall.svg',
  alt: 'The checkout page with a third line in the basket',
  width: 640,
  height: 480,
  areas: [{ x: 16, y: 288, width: 608, height: 160, label: 'A third line, and the Pay button lower' }],
};

export default {
  title: 'Oriel/Comparison',
  component: Comparison,
  args: { base: BASE, head: HEAD, caption: 'Light' },
};

export const SideBySide = {};

export const Slider = { args: { defaultMode: 'slider', defaultSplit: 60 } };

export const Overlay = { args: { defaultMode: 'overlay' } };

export const SizesDiffer = { args: { head: TALL, defaultMode: 'slider' } };

export const Same = { args: { base: { ...BASE, areas: [] }, head: { ...BASE, areas: [] }, caption: 'Dark' } };

export const NotOnTheBase = { args: { base: null, head: { ...HEAD, areas: [] } } };

export const NotOnTheHead = { args: { head: null, base: { ...BASE, areas: [] } } };

export const NeitherRan = { args: { base: null, head: null, caption: 'step 2' } };

export const Live = {
  args: {
    base: { node: <p>The checkout, live from the base.</p>, label: 'The base, live' },
    head: { node: <p>The checkout, live from the head.</p>, label: 'The head, live' },
  },
};
