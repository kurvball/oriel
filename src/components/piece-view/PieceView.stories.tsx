import { PieceView } from './PieceView.tsx';

const clean = { threw: null, errors: [], violations: [] };

export default {
  title: 'Oriel/PieceView',
  component: PieceView,
  args: {
    side: 'head',
    schemes: {
      light: {
        ...clean,
        tree: '- button "Pay now"\n- text: Two items\n- textbox "Promo code"',
      },
      dark: {
        ...clean,
        tree: '- button "Pay now"\n- text: Two items\n- textbox "Promo code"',
        violations: [{ id: 'color-contrast', help: 'Text must have enough contrast against its background' }],
      },
    },
    against: {
      light: { ...clean, tree: '- button "Pay"\n- text: Two items\n- textbox "Promo code"' },
      dark: { ...clean, tree: '- button "Pay"\n- text: Two items\n- textbox "Promo code"' },
    },
  },
};

export const Seen = {};

export const Live = {
  args: {
    schemes: null,
    against: null,
    children: <p>The pay button, as the head draws it in the app’s own view.</p>,
  },
};

export const Threw = {
  args: {
    side: 'base',
    against: null,
    schemes: {
      light: {
        ...clean,
        tree: null,
        threw: 'Cannot read properties of undefined (reading "total")',
        errors: ['Uncaught TypeError at Basket.tsx:12'],
      },
    },
  },
};

export const NotRun = { args: { schemes: null, against: null } };
