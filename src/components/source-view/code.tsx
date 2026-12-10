import { memo, useMemo, useRef, type RefObject } from 'react';
import type { Highlighted } from '../../primitives/host.tsx';
import { useHighlighted } from '../../primitives/useHighlighted.ts';
import { useScrolledTo } from '../../primitives/useScrolledTo.ts';
import { Markdown } from '../markdown/index.ts';
import { notedLines, placedNotes, type Mark, type PlacedNote, type SourceNote } from './notes.ts';

export interface CodeWords {
  label: (path: string) => string;
  lines: (start: number, end: number) => string;
  note: (title: string) => string;
  marked: (start: number, end: number) => string;
  moved: string;
  between: string;
}

type Part = Highlighted['lines'][number][number];

const TOKEN = /^[a-z0-9-]+$/;

function classOf(token: string | undefined): string | undefined {
  const kept = (token ?? '').split(/\s+/).filter((each) => TOKEN.test(each));
  return kept.length === 0 ? undefined : kept.map((each) => `oriel-code-${each}`).join(' ');
}

function Note({ placed, said }: { placed: PlacedNote; said: CodeWords }) {
  return (
    <div
      data-slot="source-view-note"
      data-moved={placed.moved || undefined}
      role="note"
      aria-label={said.note(placed.note.title)}
    >
      <span data-slot="source-view-note-head">
        <span data-slot="source-view-note-title">{placed.note.title}</span>
        {said.between}
        <span data-slot="source-view-note-lines">{said.lines(placed.start, placed.end)}</span>
      </span>
      {placed.moved && <p data-slot="source-view-note-moved">{said.moved}</p>}
      <Markdown text={placed.note.text} profile="safe" />
    </div>
  );
}

const Line = memo(function Line({
  number,
  text,
  parts,
  marked,
  told,
  held,
  noted,
  notes,
  said,
}: {
  number: number;
  text: string;
  parts?: Part[];
  marked: boolean;
  told?: string;
  held?: RefObject<HTMLDivElement | null>;
  noted: boolean;
  notes?: PlacedNote[];
  said: CodeWords;
}) {
  return (
    <>
      <div
        ref={held}
        data-slot="source-view-line"
        data-marked={marked || undefined}
        data-noted={noted || undefined}
      >
        <span data-slot="source-view-number" aria-hidden="true">
          {number}
        </span>
        {told !== undefined && <span data-oriel-hidden="">{told}</span>}
        <code data-slot="source-view-text">
          {parts
            ? parts.map((part, place) => {
                const name = classOf(part.token);
                return name ? (
                  <span key={place} className={name}>
                    {part.text}
                  </span>
                ) : (
                  part.text
                );
              })
            : text}
        </code>
      </div>
      {notes?.map((placed) => (
        <Note key={placed.key} placed={placed} said={said} />
      ))}
    </>
  );
});

export function Code({
  path,
  text,
  rows,
  language,
  highlighted,
  notes,
  mark,
  plain,
  request,
  said,
}: {
  path: string;
  text: string;
  rows: string[];
  language?: string;
  highlighted?: Highlighted;
  notes: SourceNote[];
  mark: Mark | null;
  plain: boolean;
  request?: number;
  said: CodeWords;
}) {
  const marked = useRef<HTMLDivElement | null>(null);
  useScrolledTo(
    mark === null ? undefined : `${path}:${mark.start}:${mark.end}`,
    () => marked.current,
    'center',
    [request, text],
  );
  const shown = useHighlighted(text, plain ? undefined : language, plain ? undefined : highlighted);
  const placed = useMemo(() => (plain ? [] : placedNotes(notes, rows.length)), [notes, plain, rows.length]);
  const pinned = useMemo(() => {
    const at = new Map<number, PlacedNote[]>();
    for (const each of placed) {
      const list = at.get(each.start);
      if (list) list.push(each);
      else at.set(each.start, [each]);
    }
    return at;
  }, [placed]);
  const noted = useMemo(() => notedLines(placed, rows.length), [placed, rows.length]);
  const told = mark === null ? undefined : said.marked(mark.start, mark.end);
  return (
    <div data-slot="source-view-code" role="region" aria-label={said.label(path)} tabIndex={0}>
      {rows.map((row, at) => {
        const number = at + 1;
        const first = number === mark?.start;
        return (
          <Line
            key={number}
            number={number}
            text={row}
            parts={shown?.lines[at]}
            marked={mark !== null && mark.start <= number && number <= mark.end}
            told={first ? told : undefined}
            held={first ? marked : undefined}
            noted={noted[number] ?? false}
            notes={pinned.get(number)}
            said={said}
          />
        );
      })}
    </div>
  );
}
