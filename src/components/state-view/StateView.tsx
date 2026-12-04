import { useId } from 'react';
import { OrielButton } from '../../primitives/OrielButton.tsx';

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
  const titles = { ...STATE_VIEW_WORDS.titles, ...words?.titles };
  const sayings = { ...STATE_VIEW_WORDS.says, ...words?.says };
  const titleId = useId();
  const busy = BUSY.has(kind);
  return (
    <section data-slot="state-view" data-kind={kind} aria-labelledby={titleId} aria-busy={busy || undefined}>
      <span data-slot="state-view-mark" aria-hidden="true" />
      <div data-slot="state-view-words" role={busy ? 'status' : undefined}>
        <p data-slot="state-view-title" id={titleId}>
          {title ?? titles[kind]}
        </p>
        <p data-slot="state-view-says">{says ?? sayings[kind]}</p>
      </div>
      {action && (
        <OrielButton slot="state-view-action" look="primary" onClick={action.onClick}>
          {action.label}
        </OrielButton>
      )}
    </section>
  );
}
