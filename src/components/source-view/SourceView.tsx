import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DrawLink, Highlighted } from '../../primitives/host.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useHighlighted } from '../../primitives/useHighlighted.ts';
import { useScrolledTo } from '../../primitives/useScrolledTo.ts';
import { useWords } from '../../primitives/words.tsx';
import { Markdown } from '../markdown/index.ts';
import { folderOf, joinedIn, linesOf } from './paths.ts';

export interface SourceNote {
  start: number;
  end: number;
  title: string;
  text: string;
}

export type SourceState = 'text' | 'loading' | 'failed' | 'missing' | 'binary' | 'large' | 'withheld';

export interface SourceViewWords {
  label: (path: string) => string;
  lines: (start: number, end: number) => string;
  note: (title: string) => string;
  loading: string;
  failed: (why: string) => string;
  missing: string;
  binary: string;
  large: string;
  withheld: string;
  empty: string;
  truncated: string;
  changed: string;
  source: string;
  formatted: string;
}

export const SOURCE_VIEW_WORDS: SourceViewWords = {
  label: (path) => `The text of ${path}`,
  lines: (start, end) => (start === end ? `line ${start}` : `lines ${start} to ${end}`),
  note: (title) => `What ${title} does`,
  loading: 'Reading the file…',
  failed: (why) => `This file couldn’t be read: ${why}`,
  missing: 'This file isn’t here.',
  binary: 'A binary file: there is no text to show.',
  large: 'This file is too large to show.',
  withheld: 'This file is withheld, so its text isn’t shown.',
  empty: 'This file is empty.',
  truncated: 'Only the start of this file is shown, without highlighting or notes.',
  changed: 'This file has changed since its notes were written.',
  source: 'Show the source',
  formatted: 'Show it formatted',
};

export interface SourceViewProps {
  path: string;
  text?: string;
  language?: string;
  state?: SourceState;
  why?: string;
  summary?: string;
  notes?: SourceNote[];
  line?: number;
  truncated?: boolean;
  changed?: boolean;
  markdown?: boolean;
  source?: boolean;
  onSourceChange?: (source: boolean) => void;
  highlighted?: Highlighted;
  onOpenFile?: (path: string, line?: number) => void;
  words?: Partial<SourceViewWords>;
}

const HIGHLIGHT_MOST = 120_000;

function Note({ note, said }: { note: SourceNote; said: SourceViewWords }) {
  return (
    <div data-slot="source-view-note" role="note" aria-label={said.note(note.title)}>
      <span data-slot="source-view-note-head">
        <span data-slot="source-view-note-title">{note.title}</span>
        {' · '}
        <span data-slot="source-view-note-lines">{said.lines(note.start, note.end)}</span>
      </span>
      <Markdown text={note.text} profile="safe" />
    </div>
  );
}

function Code({
  path,
  text,
  language,
  highlighted,
  notes,
  line,
  plain,
  said,
}: {
  path: string;
  text: string;
  language?: string;
  highlighted?: Highlighted;
  notes: SourceNote[];
  line?: number;
  plain: boolean;
  said: SourceViewWords;
}) {
  const marked = useRef<HTMLDivElement | null>(null);
  useScrolledTo(line === undefined ? undefined : `${path}:${line}`, () => marked.current, 'center');
  const rows = useMemo(() => linesOf(text), [text]);
  const shown = useHighlighted(
    text,
    plain || text.length > HIGHLIGHT_MOST ? undefined : language,
    highlighted,
  );
  const pinned = useMemo(() => {
    const at = new Map<number, SourceNote[]>();
    for (const note of plain ? [] : notes) at.set(note.start, [...(at.get(note.start) ?? []), note]);
    return at;
  }, [notes, plain]);
  const noted = (number: number) =>
    !plain && notes.some((note) => note.start <= number && number <= note.end);
  const tokens = (at: number): ReactNode => {
    const parts = shown?.lines[at];
    if (!parts) return rows[at];
    return parts.map((part, place) =>
      part.token ? (
        <span key={place} className={`oriel-code-${part.token}`}>
          {part.text}
        </span>
      ) : (
        part.text
      ),
    );
  };
  return (
    <div data-slot="source-view-code" role="region" aria-label={said.label(path)} tabIndex={0}>
      {rows.map((_, at) => {
        const number = at + 1;
        return (
          <Fragment key={number}>
            <div
              ref={number === line ? marked : undefined}
              data-slot="source-view-line"
              data-marked={number === line || undefined}
              data-noted={noted(number) || undefined}
            >
              <span data-slot="source-view-number" aria-hidden="true">
                {number}
              </span>
              <code data-slot="source-view-text">{tokens(at)}</code>
            </div>
            {pinned.get(number)?.map((note) => (
              <Note key={`${note.start}:${note.end}:${note.title}`} note={note} said={said} />
            ))}
          </Fragment>
        );
      })}
    </div>
  );
}

export function SourceView({
  path,
  text,
  language,
  state = 'text',
  why,
  summary,
  notes = [],
  line,
  truncated = false,
  changed = false,
  markdown = false,
  source,
  onSourceChange,
  highlighted,
  onOpenFile,
  words,
}: SourceViewProps) {
  const said = useWords('SourceView', SOURCE_VIEW_WORDS, words);
  const [sourceHere, setSourceHere] = useState(false);
  const asSource = source ?? sourceHere;
  const drawLink = useMemo((): DrawLink | undefined => {
    if (!onOpenFile) return undefined;
    return ({ href, children }) => {
      const target = joinedIn(folderOf(path), href);
      if (target === null) return undefined;
      return (
        <button
          type="button"
          data-slot="source-view-link"
          onClick={() => onOpenFile(target.path, target.line)}
        >
          {children}
        </button>
      );
    };
  }, [onOpenFile, path]);
  const shown = state === 'text' && text !== undefined;
  const reason =
    state === 'failed' ? said.failed(why ?? '') : state === 'text' ? said.empty : (why ?? said[state]);
  const formatted = markdown && !truncated && !asSource;
  return (
    <div data-slot="source-view" data-state={state} aria-busy={state === 'loading' || undefined}>
      {shown && (summary || changed || truncated || (markdown && !truncated)) && (
        <div data-slot="source-view-about">
          {summary && (
            <div data-slot="source-view-summary">
              <Markdown text={summary} profile="safe" drawLink={drawLink} />
            </div>
          )}
          {changed && <p data-slot="source-view-changed">{said.changed}</p>}
          {truncated && <p data-slot="source-view-truncated">{said.truncated}</p>}
          {markdown && !truncated && (
            <OrielButton
              slot="source-view-switch"
              look="quiet"
              onClick={() => {
                setSourceHere(!asSource);
                onSourceChange?.(!asSource);
              }}
            >
              {asSource ? said.formatted : said.source}
            </OrielButton>
          )}
        </div>
      )}
      {!shown || text === '' ? (
        <p data-slot="source-view-state" role={state === 'loading' ? 'status' : undefined}>
          {reason}
        </p>
      ) : formatted ? (
        <div data-slot="source-view-formatted">
          <Markdown text={text} profile="full" drawLink={drawLink} />
        </div>
      ) : (
        <Code
          path={path}
          text={text}
          language={language}
          highlighted={highlighted}
          notes={notes}
          line={line}
          plain={truncated}
          said={said}
        />
      )}
    </div>
  );
}
