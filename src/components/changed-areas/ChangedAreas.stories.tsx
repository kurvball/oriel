import { ChangedAreas } from './ChangedAreas.tsx';

const PAY = { x: 368, y: 312, width: 256, height: 60, label: 'The Pay button' };

export default {
  title: 'Oriel/ChangedAreas',
  component: ChangedAreas,
  args: {
    width: 640,
    height: 400,
    areas: [PAY],
    children: (
      <img
        src="/figures/checkout-head.svg"
        alt="The checkout page, with a wider green Pay button"
        width={640}
        height={400}
      />
    ),
  },
};

export const OneArea = {};

export const Several = {
  args: { areas: [PAY, { x: 16, y: 128, width: 608, height: 80 }] },
};

export const NoAreas = { args: { areas: [] } };
