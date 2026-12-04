import { DOC } from '../../../test/fixtures/stories.ts';
import { Document } from './Document.tsx';

export default { title: 'Oriel/Document', component: Document, args: { doc: DOC } };

export const Draft = { args: { doc: { ...DOC, state: 'draft' } } };

export const Ready = {};

export const Writing = {
  args: {
    doc: {
      ...DOC,
      state: 'writing',
      sections: [
        DOC.sections[1],
        {
          id: 'next',
          heading: 'Next',
          state: 'writing',
          blocks: [{ kind: 'text', text: 'Saved baskets come' }],
        },
      ],
    },
  },
};

export const Empty = { args: { doc: { ...DOC, state: 'draft', sections: [] } } };
