import { Figure } from './Figure.tsx';

export default {
  title: 'Oriel/Figure',
  component: Figure,
  args: {
    alt: 'Basket totals before and after the fix',
    src: '/figures/basket.svg',
    caption: 'Totals for the same three baskets.',
  },
};

export const Image = {};

export const Blocked = { args: { src: 'https://tracker.example.com/chart.png' } };

export const Diagram = {
  args: {
    alt: 'The card flow retries twice; the invoice flow never does',
    src: undefined,
    caption: 'How each flow answers a failed payment.',
    children: (
      <svg
        viewBox="0 0 200 60"
        role="img"
        aria-label="The card flow retries twice; the invoice flow never does"
        width="200"
        height="60"
      >
        <rect x="4" y="8" width="80" height="20" rx="4" fill="none" stroke="currentColor" />
        <text x="44" y="22" fontSize="9" textAnchor="middle" fill="currentColor">
          Card: retry ×2
        </text>
        <rect x="116" y="32" width="80" height="20" rx="4" fill="none" stroke="currentColor" />
        <text x="156" y="46" fontSize="9" textAnchor="middle" fill="currentColor">
          Invoice: no retry
        </text>
      </svg>
    ),
  },
};
