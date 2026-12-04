import { useMemo } from 'react';
import { diffLines, type DiffLine } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface TextDiffWords {
  label: string;
  same: string;
  unchanged: (count: number) => string;
  removed: string;
  added: string;
  noBase: string;
  noHead: string;
}

export const TEXT_DIFF_WORDS: TextDiffWords = {
  label: 'Changes by line',
  same: 'No changes.',
  unchanged: (count) => `${count} unchanged ${count === 1 ? 'line' : 'lines'}`,
  removed: 'Removed: ',
  added: 'Added: ',
  noBase: 'Not on the base.',
  noHead: 'Not on the head.',
};

export interface TextDiffProps {
  base: string | null;
  head: string | null;
  context?: number;
  words?: Partial<TextDiffWords>;
}

type Piece = { line: DiffLine } | { fold: DiffLine[] };

function piecesOf(lines: DiffLine[], context: number): Piece[] {
  const near = lines.map(() => Number.POSITIVE_INFINITY);
  let last = Number.NEGATIVE_INFINITY;
  lines.forEach((line, at) => {
    if (line.kind !== 'same') last = at;
    near[at] = at - last;
  });
  last = Number.POSITIVE_INFINITY;
  for (let at = lines.length - 1; at >= 0; at -= 1) {
    if (lines[at]!.kind !== 'same') last = at;
    near[at] = Math.min(near[at]!, last - at);
  }
  const pieces: Piece[] = [];
  let hidden: DiffLine[] = [];
  const flush = () => {
    if (hidden.length > 1) pieces.push({ fold: hidden });
    else pieces.push(...hidden.map((line) => ({ line })));
    hidden = [];
  };
  lines.forEach((line, at) => {
    if (near[at]! > context) hidden.push(line);
    else {
      flush();
      pieces.push({ line });
    }
  });
  flush();
  return pieces;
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
    </div>
  );
}

export function TextDiff({ base, head, context = 3, words }: TextDiffProps) {
  const said = useWords('TextDiff', TEXT_DIFF_WORDS, words);
  const lines = useMemo(() => diffLines(base ?? '', head ?? ''), [base, head]);
  const pieces = useMemo(() => piecesOf(lines, Math.max(0, context)), [lines, context]);
  const changed = lines.some((line) => line.kind !== 'same');
  const missing =
    base === null && head === null ? 'both' : base === null ? 'base' : head === null ? 'head' : undefined;
  return (
    <div
      data-slot="text-diff"
      role="group"
      aria-label={said.label}
      data-changed={changed || undefined}
      data-missing={missing}
    >
      {base === null && <p data-slot="text-diff-missing">{said.noBase}</p>}
      {head === null && <p data-slot="text-diff-missing">{said.noHead}</p>}
      {!changed && missing !== 'both' && <p data-slot="text-diff-same">{said.same}</p>}
      {lines.length > 0 && (
        <div data-slot="text-diff-lines">
          {pieces.map((piece, at) =>
            'fold' in piece ? (
              <details key={at} data-slot="text-diff-fold">
                <summary data-slot="text-diff-fold-summary">{said.unchanged(piece.fold.length)}</summary>
                {piece.fold.map((line, index) => (
                  <Line key={index} line={line} words={said} />
                ))}
              </details>
            ) : (
              <Line key={at} line={piece.line} words={said} />
            ),
          )}
        </div>
      )}
    </div>
  );
}
