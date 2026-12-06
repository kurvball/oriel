import { useId, useState, type KeyboardEvent } from 'react';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useCallWhenSet, useFocusOnce } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';

export type MemoryKind = 'decided' | 'why' | 'taught';

export type MemoryState = 'kept' | 'corrected' | 'forgotten';

export interface MemoryNote {
  id: string;
  kind: MemoryKind;
  text: string;
  from: string;
  state?: MemoryState;
  when?: string;
}

export interface MemoryListWords {
  kinds: Record<MemoryKind, string>;
  correct: string;
  forget: string;
  undo: string;
  field: string;
  keep: string;
  needed: string;
  cancel: string;
  corrected: (when: string | undefined) => string;
  forgotten: (when: string | undefined) => string;
  empty: string;
}

export const MEMORY_LIST_WORDS: MemoryListWords = {
  kinds: { decided: 'What you decided', why: 'Why', taught: 'What each phase taught' },
  correct: 'Correct',
  forget: 'Forget',
  undo: 'Undo',
  field: 'The note, in your words',
  keep: 'Keep it',
  needed: 'Write the note to keep it.',
  cancel: 'Cancel',
  corrected: (when) => (when ? `You corrected it ${when}` : 'You corrected it'),
  forgotten: (when) => (when ? `Forgotten, as you asked ${when}` : 'Forgotten, as you asked'),
  empty: 'Nothing kept yet',
};

const KINDS: MemoryKind[] = ['decided', 'why', 'taught'];

const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' } as const;

type Target = 'field' | 'correct' | 'forget' | 'undo';

type Action = Exclude<Target, 'field'>;

type Spot = Target | 'heading' | 'empty';

interface Focus {
  id: string;
  to: Target;
  at: number;
  count: number;
}

const ACTIONS: Action[] = ['correct', 'forget', 'undo'];

const stateOf = (note: MemoryNote): MemoryState => note.state ?? 'kept';

const orderOf = (notes: MemoryNote[]) => {
  const ids = new Set<string>();
  const known = notes.filter((note) => {
    if (!KINDS.includes(note.kind) || ids.has(note.id)) return false;
    ids.add(note.id);
    return true;
  });
  return KINDS.flatMap((kind) => known.filter((note) => note.kind === kind));
};

export interface MemoryListProps {
  notes: MemoryNote[];
  onCorrect?: (id: string, text: string) => void;
  onForget?: (id: string) => void;
  onRestore?: (id: string) => void;
  editing?: string | null;
  onEditingChange?: (id: string | null) => void;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<MemoryListWords>;
}

export function MemoryList({
  notes,
  onCorrect,
  onForget,
  onRestore,
  editing,
  onEditingChange,
  level = 3,
  words,
}: MemoryListProps) {
  const said = useWords('MemoryList', MEMORY_LIST_WORDS, words);
  const id = useId();
  const [own, setOwn] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [focus, setFocus] = useState<Focus>();
  const ordered = orderOf(notes);
  const editable = (note: MemoryNote) => stateOf(note) !== 'forgotten' && onCorrect !== undefined;
  const open = (editing === undefined ? own : editing) ?? undefined;
  const [seen, setSeen] = useState(open);
  const move = (note: string, to: Target) =>
    setFocus((before) => ({
      id: note,
      to,
      at: Math.max(
        0,
        ordered.findIndex((each) => each.id === note),
      ),
      count: (before?.count ?? 0) + 1,
    }));
  if (open !== seen) {
    setSeen(open);
    if (open !== undefined) move(open, 'field');
  }
  const edit = (next: string | null) => {
    if (editing === undefined) setOwn(next);
    onEditingChange?.(next);
  };
  const dropped = open !== undefined && !ordered.some((note) => note.id === open && editable(note));
  useCallWhenSet(dropped ? open : undefined, (gone) => {
    setDrafts(({ [gone]: _gone, ...rest }) => rest);
    edit(null);
  });
  const has = (note: MemoryNote, to: Target) => {
    if (to === 'field') return open === note.id && editable(note);
    if (to === 'undo') return stateOf(note) === 'forgotten' && onRestore !== undefined;
    if (stateOf(note) === 'forgotten' || open === note.id) return false;
    return to === 'correct' ? onCorrect !== undefined : onForget !== undefined;
  };
  const waiting = (note: MemoryNote, to: Target) =>
    to === 'field'
      ? open !== note.id && editable(note)
      : to === 'undo'
        ? stateOf(note) !== 'forgotten'
        : stateOf(note) === 'forgotten' || open === note.id;
  const resolve = (): { id: string; to: Spot } | undefined => {
    if (!focus) return undefined;
    const index = ordered.findIndex((note) => note.id === focus.id);
    const note = ordered[index];
    if (note && has(note, focus.to)) return { id: note.id, to: focus.to };
    if (note && waiting(note, focus.to)) return undefined;
    const from = note ? index + 1 : Math.min(focus.at, ordered.length);
    const around = [...ordered.slice(from), ...ordered.slice(0, note ? index : from).toReversed()];
    for (const each of around) {
      const to = ACTIONS.find((action) => has(each, action));
      if (to) return { id: each.id, to };
    }
    return ordered[0] ? { id: ordered[0].kind, to: 'heading' } : { id: '', to: 'empty' };
  };
  const spot = resolve();
  const { target, scope, pressed } = useFocusOnce(
    spot && focus ? String(focus.count) : undefined,
    spot?.to !== 'field',
  );
  const refFor = (key: string, to: Spot) => (spot?.id === key && spot.to === to ? target : undefined);
  const close = (note: MemoryNote) => {
    setDrafts(({ [note.id]: _gone, ...rest }) => rest);
    edit(null);
    move(note.id, 'correct');
  };
  const keep = (note: MemoryNote, text: string) => {
    const value = text.trim();
    if (value === '') return;
    if (value !== note.text.trim()) onCorrect?.(note.id, value);
    close(note);
  };
  const act = (note: MemoryNote, to: Action, element: HTMLElement) => {
    pressed(element);
    if (to === 'correct') edit(note.id);
    if (to === 'forget') {
      onForget?.(note.id);
      move(note.id, 'undo');
    }
    if (to === 'undo') {
      onRestore?.(note.id);
      move(note.id, onForget ? 'forget' : 'correct');
    }
  };
  const Heading = HEADINGS[level];
  if (ordered.length === 0) {
    const lost = spot?.to === 'empty';
    return (
      <p
        ref={(element) => {
          scope(element);
          target(lost ? element : null);
        }}
        data-slot="memory-list-empty"
        tabIndex={lost ? -1 : undefined}
      >
        {said.empty}
      </p>
    );
  }
  return (
    <div ref={scope} data-slot="memory-list">
      {KINDS.map((kind) => {
        const group = ordered.filter((note) => note.kind === kind);
        if (group.length === 0) return null;
        const lost = spot?.to === 'heading' && spot.id === kind;
        return (
          <div key={kind} data-slot="memory-list-group" data-kind={kind}>
            <Heading
              ref={refFor(kind, 'heading')}
              data-slot="memory-list-heading"
              tabIndex={lost ? -1 : undefined}
            >
              {said.kinds[kind]}
            </Heading>
            <ul data-slot="memory-list-notes">
              {group.map((note, at) => {
                const state = stateOf(note);
                const base = `${id}-${kind}-${at}`;
                if (has(note, 'field')) {
                  const text = drafts[note.id] ?? note.text;
                  const empty = text.trim() === '';
                  const escape = (event: KeyboardEvent<HTMLElement>) => {
                    if (event.nativeEvent.isComposing || event.key !== 'Escape') return;
                    event.preventDefault();
                    event.stopPropagation();
                    close(note);
                  };
                  const keys = (event: KeyboardEvent<HTMLElement>) => {
                    escape(event);
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                      event.preventDefault();
                      keep(note, text);
                    }
                  };
                  return (
                    <li
                      key={note.id}
                      data-slot="memory-note"
                      data-kind={kind}
                      data-state={state}
                      data-editing=""
                    >
                      <form
                        data-slot="memory-note-field"
                        onSubmit={(event) => {
                          event.preventDefault();
                          keep(note, text);
                        }}
                      >
                        <textarea
                          ref={refFor(note.id, 'field')}
                          data-slot="memory-note-input"
                          aria-label={said.field}
                          rows={3}
                          value={text}
                          onKeyDown={keys}
                          onChange={(event) =>
                            setDrafts((before) => ({ ...before, [note.id]: event.target.value }))
                          }
                        />
                        <span data-slot="memory-note-field-actions">
                          <OrielButton
                            slot="memory-note-cancel"
                            look="quiet"
                            onClick={() => close(note)}
                            onKeyDown={escape}
                          >
                            {said.cancel}
                          </OrielButton>{' '}
                          <OrielButton
                            slot="memory-note-keep"
                            look="primary"
                            type="submit"
                            reason={empty ? said.needed : undefined}
                            onKeyDown={escape}
                          >
                            {said.keep}
                          </OrielButton>
                        </span>
                      </form>
                    </li>
                  );
                }
                const actions = ACTIONS.filter((to) => has(note, to));
                return (
                  <li key={note.id} data-slot="memory-note" data-kind={kind} data-state={state}>
                    <span data-slot="memory-note-words">
                      <span data-slot="memory-note-text" id={`${base}-text`}>
                        {note.text}
                      </span>{' '}
                      <span data-slot="memory-note-from">
                        {state === 'forgotten'
                          ? said.forgotten(note.when)
                          : state === 'corrected'
                            ? said.corrected(note.when)
                            : note.from}
                      </span>
                    </span>
                    {actions.length > 0 && ' '}
                    {actions.length > 0 && (
                      <span data-slot="memory-note-actions">
                        {has(note, 'correct') && (
                          <button
                            ref={refFor(note.id, 'correct')}
                            type="button"
                            data-slot="memory-note-correct"
                            data-oriel-button="quiet"
                            aria-describedby={`${base}-text`}
                            onClick={(event) => act(note, 'correct', event.currentTarget)}
                          >
                            {said.correct}
                          </button>
                        )}
                        {has(note, 'correct') && has(note, 'forget') && ' '}
                        {has(note, 'forget') && (
                          <button
                            ref={refFor(note.id, 'forget')}
                            type="button"
                            data-slot="memory-note-forget"
                            data-oriel-button="quiet"
                            aria-describedby={`${base}-text`}
                            onClick={(event) => act(note, 'forget', event.currentTarget)}
                          >
                            {said.forget}
                          </button>
                        )}
                        {has(note, 'undo') && (
                          <button
                            ref={refFor(note.id, 'undo')}
                            type="button"
                            data-slot="memory-note-undo"
                            data-oriel-button="quiet"
                            aria-describedby={`${base}-text`}
                            onClick={(event) => act(note, 'undo', event.currentTarget)}
                          >
                            {said.undo}
                          </button>
                        )}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
