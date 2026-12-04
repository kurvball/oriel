import { DOC } from '../../../test/fixtures/stories.ts';
import { DocSection } from './DocSection.tsx';

export default { title: 'Oriel/DocSection', component: DocSection, args: { section: DOC.sections[1] } };

export const Ready = {};

export const Writing = {
  args: {
    section: {
      id: 'w',
      heading: 'Fixed',
      state: 'writing',
      blocks: [{ kind: 'text', text: 'Percentage coupons now take their' }],
    },
  },
};

export const Changed = { args: { section: DOC.sections[0] } };

export const ChangeShown = { args: { section: DOC.sections[0], showChange: true } };
