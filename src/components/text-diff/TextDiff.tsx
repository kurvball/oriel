import { useMemo } from 'react';
import { diffLines, type DiffLine } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface TextDiffWords {
  label: string;
  lines: string;
  same: string;
  unchanged: (count: number) => string;
  removed: string;
  added: string;
  noBase: string;
  noHead: string;
  base: string;
  head: string;
}

export const TEXT_DIFF_WORDS: TextDiffWords = {
  label: 'Changes by line',
  lines: 'Lines',
  same: 'No changes.',
  unchanged: (count) => `${count} unchanged ${count === 1 ? 'line' : 'lines'}`,
  removed: 'Removed: ',
  added: 'Added: ',
  noBase: 'Not on the base.',
  noHead: 'Not on the head.',
  base: 'Base',
  head: 'Head',
};

export type TextDiffLayout = 'lines' | 'split';

export interface TextDiffProps {
  base: string | null;
  head: string | null;
  context?: number;
  layout?: TextDiffLayout;
  words?: Partial<TextDiffWords>;
}

interface Row {
  base?: DiffLine;
  head?: DiffLine;
}

type Piece<T> = { one: T } | { fold: T[] };

function piecesOf<T>(items: T[], changed: (item: T) => boolean, context: number): Piece<T>[] {
  const near = items.map(() => Number.POSITIVE_INFINITY);
  let last = Number.NEGATIVE_INFINITY;
  items.forEach((item, at) => {
    if (changed(item)) last = at;
    near[at] = at - last;
  });
  last = Number.POSITIVE_INFINITY;
  for (let at = items.length - 1; at >= 0; at -= 1) {
    if (changed(items[at]!)) last = at;
    near[at] = Math.min(near[at]!, last - at);
  }
  const pieces: Piece<T>[] = [];
  let hidden: T[] = [];
  const flush = () => {
    if (hidden.length > 1) pieces.push({ fold: hidden });
    else pieces.push(...hidden.map((one) => ({ one })));
    hidden = [];
  };
  items.forEach((item, at) => {
    if (near[at]! > context) hidden.push(item);
    else {
      flush();
      pieces.push({ one: item });
    }
  });
  flush();
  return pieces;
}

function rowsOf(lines: DiffLine[]): Row[] {
  const rows: Row[] = [];
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];
  const flush = () => {
    for (let at = 0; at < Math.max(removed.length, added.length); at += 1)
      rows.push({ base: removed[at], head: added[at] });
    removed = [];
    added = [];
  };
  for (const line of lines) {
    if (line.kind === 'deleted') {
      if (added.length > 0) flush();
      removed.push(line);
    } else if (line.kind === 'inserted') added.push(line);
    else {
      flush();
      rows.push({ base: line, head: line });
    }
  }
  flush();
  return rows;
}

const lineChanged = (line: DiffLine) => line.kind !== 'same';
const rowChanged = (row: Row) => row.base?.kind !== 'same' || row.head?.kind !== 'same';

function Text({ line, words }: { line: DiffLine; words: TextDiffWords }) {
  return (
    <code data-slot="text-diff-text">
      {line.kind !== 'same' && (
        <span data-slot="text-diff-word" data-oriel-hidden="">
          {line.kind === 'deleted' ? words.removed : words.added}
        </span>
      )}
      {line.parts
        ? line.parts.map((part, at) =>
            part.kind === 'same' ? (
              part.text
            ) : part.kind === 'deleted' ? (
              <del key={at} data-slot="text-diff-deleted">
                {part.text}
              </del>
            ) : (
              <ins key={at} data-slot="text-diff-inserted">
                {part.text}
              </ins>
            ),
          )
        : line.text}
    </code>
  );
}

function Line({ line, words }: { line: DiffLine; words: TextDiffWords }) {
  return (
    <div data-slot="text-diff-line" data-kind={line.kind}>
      <span data-slot="text-diff-number" aria-hidden="true">
        {line.base ?? ''}
      </span>
      <span data-slot="text-diff-number" aria-hidden="true">
        {line.head ?? ''}
      </span>
      <Text line={line} words={words} />
    </div>
  );
}

function Side({
  line,
  side,
  echo = false,
  words,
}: {
  line?: DiffLine;
  side: 'base' | 'head';
  echo?: boolean;
  words: TextDiffWords;
}) {
  if (!line) return <span data-slot="text-diff-side" data-side={side} data-kind="none" />;
  return (
    <span data-slot="text-diff-side" data-side={side} data-kind={line.kind} aria-hidden={echo || undefined}>
      <span data-slot="text-diff-number" aria-hidden="true">
        {side === 'base' ? line.base : line.head}
      </span>
      <Text line={line} words={words} />
    </span>
  );
}

function SplitRow({ row, words }: { row: Row; words: TextDiffWords }) {
  const changed = rowChanged(row);
  return (
    <div data-slot="text-diff-row" data-changed={changed || undefined}>
      <Side line={row.base} side="base" words={words} />
      <Side line={row.head} side="head" echo={!changed} words={words} />
    </div>
  );
}

export function TextDiff({ base, head, context = 3, layout = 'lines', words }: TextDiffProps) {
  const said = useWords('TextDiff', TEXT_DIFF_WORDS, words);
  const lines = useMemo(() => diffLines(base ?? '', head ?? ''), [base, head]);
  const shown = Math.max(0, context);
  const pieces = useMemo(
    () => (layout === 'lines' ? piecesOf(lines, lineChanged, shown) : []),
    [layout, lines, shown],
  );
  const rows = useMemo(
    () => (layout === 'split' ? piecesOf(rowsOf(lines), rowChanged, shown) : []),
    [layout, lines, shown],
  );
  const changed = lines.some(lineChanged);
  const missing =
    base === null && head === null ? 'both' : base === null ? 'base' : head === null ? 'head' : undefined;
  const fold = (count: number) => (
    <summary data-slot="text-diff-fold-summary">{said.unchanged(count)}</summary>
  );
  return (
    <div
      data-slot="text-diff"
      role="group"
      aria-label={said.label}
      data-layout={layout === 'split' ? 'split' : undefined}
      data-changed={changed || undefined}
      data-missing={missing}
    >
      {base === null && <p data-slot="text-diff-missing">{said.noBase}</p>}
      {head === null && <p data-slot="text-diff-missing">{said.noHead}</p>}
      {!changed && missing !== 'both' && <p data-slot="text-diff-same">{said.same}</p>}
      {lines.length > 0 && layout === 'lines' && (
        <div data-slot="text-diff-lines" tabIndex={0} role="region" aria-label={said.lines}>
          {pieces.map((piece, at) =>
            'fold' in piece ? (
              <details key={at} data-slot="text-diff-fold">
                {fold(piece.fold.length)}
                {piece.fold.map((line, index) => (
                  <Line key={index} line={line} words={said} />
                ))}
              </details>
            ) : (
              <Line key={at} line={piece.one} words={said} />
            ),
          )}
        </div>
      )}
      {lines.length > 0 && layout === 'split' && (
        <div data-slot="text-diff-rows">
          <div data-slot="text-diff-heads" aria-hidden="true">
            <span data-slot="text-diff-head" data-side="base">
              {said.base}
            </span>
            <span data-slot="text-diff-head" data-side="head">
              {said.head}
            </span>
          </div>
          {rows.map((piece, at) =>
            'fold' in piece ? (
              <details key={at} data-slot="text-diff-fold">
                {fold(piece.fold.length)}
                {piece.fold.map((row, index) => (
                  <SplitRow key={index} row={row} words={said} />
                ))}
              </details>
            ) : (
              <SplitRow key={at} row={piece.one} words={said} />
            ),
          )}
        </div>
      )}
    </div>
  );
}
