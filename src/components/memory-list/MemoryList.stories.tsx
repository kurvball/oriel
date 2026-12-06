import type { MemoryNote } from './MemoryList.tsx';
import { MemoryList } from './MemoryList.tsx';

const notes: MemoryNote[] = [
  {
    id: 'promo',
    kind: 'decided',
    text: 'Promo codes keep working on the new page, and a code’s discount reaches the payment.',
    from: 'You, yesterday at 16:39',
  },
  {
    id: 'emails',
    kind: 'decided',
    text: 'The order emails stay as they are, word for word.',
    from: 'Your brief',
  },
  {
    id: 'where',
    kind: 'why',
    text: 'Most who leave do it at the account step, or where shipping first shows, so the work takes those two first.',
    from: 'Last month’s checkout events',
  },
  {
    id: 'quote',
    kind: 'taught',
    text: 'Phase 1: a shipping quote can take a second, so the cart shows its total without it until it comes.',
    from: 'Phase 1’s review',
  },
  {
    id: 'cents',
    kind: 'taught',
    text: 'Phase 1: taxes round per line, not on the total, or the cart and the payment differ by a cent.',
    from: 'Phase 1, tried',
  },
];

export default {
  title: 'Oriel/MemoryList',
  component: MemoryList,
  args: {
    notes,
    onCorrect: () => undefined,
    onForget: () => undefined,
    onRestore: () => undefined,
  },
};

export const Kept = {};

export const CorrectedAndForgotten = {
  args: {
    notes: notes.map((note) =>
      note.id === 'emails'
        ? {
            ...note,
            text: 'The order emails keep their words; only the logo changes.',
            state: 'corrected',
            when: 'at 10:12',
          }
        : note.id === 'cents'
          ? { ...note, state: 'forgotten', when: 'at 10:20' }
          : note.id === 'quote'
            ? { ...note, state: 'corrected' }
            : note,
    ),
  },
};

export const Correcting = {
  args: { editing: 'emails', onEditingChange: () => undefined },
};

export const ForgetOnly = {
  args: {
    onCorrect: undefined,
    notes: notes.map((note) =>
      note.id === 'where' ? { ...note, state: 'forgotten', when: 'at 10:20' } : note,
    ),
  },
};

export const ReadOnly = {
  args: { onCorrect: undefined, onForget: undefined, onRestore: undefined },
};

export const OneKind = {
  args: { notes: notes.filter((note) => note.kind === 'taught'), level: 4 },
};

export const LongWords = {
  args: {
    notes: [
      {
        id: 'long',
        kind: 'decided',
        text: 'Keep https://example.test/a/very/long/address/that/goes/on/and/on/without/a/single/break/in/it as the lookup.',
        from: 'A message from a teammate with a rather long name, on the morning of the second day',
      },
    ],
  },
};

export const NothingKept = {
  args: { notes: [] },
};
