import { useId } from 'react';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useWords } from '../../primitives/words.tsx';
import { useMountedText } from '../../primitives/useMountedText.ts';
import { HIDDEN } from '../../primitives/hidden.ts';

export const STATE_KINDS = [
  'loading',
  'empty',
  'offline',
  'blocked',
  'generating',
  'permission',
  'failure',
  'recovery',
] as const;
export type StateKind = (typeof STATE_KINDS)[number];

export interface StateViewWords {
  titles: Record<StateKind, string>;
  says: Record<StateKind, string>;
}

export const STATE_VIEW_WORDS: StateViewWords = {
  titles: {
    loading: 'Loading…',
    empty: 'Nothing here yet',
    offline: "You're offline",
    blocked: 'Waiting on something else',
    generating: 'Writing…',
    permission: "You don't have access",
    failure: 'Something went wrong',
    recovery: 'Picking up where you left off',
  },
  says: {
    loading: 'This takes a moment.',
    empty: 'When there is something to show, it shows here.',
    offline: 'Your work is kept here, and goes out when you reconnect.',
    blocked: 'This can start once what it waits on is done.',
    generating: 'The first words show as soon as they arrive.',
    permission: 'Ask someone who has access to share it with you.',
    failure: 'Nothing was lost. Try again, or come back later.',
    recovery: 'What you had before is coming back.',
  },
};

const BUSY: ReadonlySet<StateKind> = new Set(['loading', 'generating', 'recovery']);

export interface StateViewProps {
  kind: StateKind;
  title?: string;
  says?: string;
  action?: { label: string; onClick: () => void };
  words?: Partial<StateViewWords>;
}

export function StateView({ kind, title, says, action, words }: StateViewProps) {
  const said = useWords('StateView', STATE_VIEW_WORDS, words);
  const titles = said.titles;
  const sayings = said.says;
  const titleId = useId();
  const busy = BUSY.has(kind);
  const heading = title ?? titles[kind];
  const sentence = says ?? sayings[kind];
  const announced = useMountedText(`${heading} ${sentence}`);
  return (
    <section data-slot="state-view" data-kind={kind} aria-labelledby={titleId}>
      <span data-slot="state-view-mark" aria-hidden="true" />
      <p data-slot="state-view-title" id={titleId}>
        {heading}
      </p>
      <p data-slot="state-view-says">{sentence}</p>
      {busy && (
        <p data-slot="state-view-status" style={HIDDEN} role="status">
          {announced}
        </p>
      )}
      {action && (
        <OrielButton slot="state-view-action" look="primary" onClick={action.onClick}>
          {action.label}
        </OrielButton>
      )}
    </section>
  );
}
