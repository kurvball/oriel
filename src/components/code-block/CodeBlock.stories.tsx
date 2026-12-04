import { CodeBlock } from './CodeBlock.tsx';

const CODE =
  'export function total(items: Item[], coupon: Coupon): number {\n  return sum(items) - discountOf(coupon, sum(items));\n}';

export default {
  title: 'Oriel/CodeBlock',
  component: CodeBlock,
  args: { code: CODE, language: 'ts' },
};

export const Plain = { args: { language: undefined } };

export const Highlighted = {
  args: {
    highlighted: {
      lines: [
        [
          { text: 'export', token: 'token-keyword' },
          { text: ' ' },
          { text: 'function', token: 'token-keyword' },
          { text: ' ' },
          { text: 'total', token: 'token-function' },
          { text: '(items: Item[], coupon: Coupon): ' },
          { text: 'number', token: 'token-constant' },
          { text: ' {' },
        ],
        [
          { text: '  ' },
          { text: 'return', token: 'token-keyword' },
          { text: ' sum(items) - discountOf(coupon, sum(items));' },
        ],
        [{ text: '}' }],
      ],
    },
  },
};

export const Copied = { args: { copied: true } };

export const LongLines = {
  args: {
    code: 'const message = `A percentage coupon takes its share of the basket, and a fixed coupon takes its amount, never more than the basket itself, rounded to the cent.`;',
    wrap: false,
  },
};
