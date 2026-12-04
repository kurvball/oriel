import { useMemo } from 'react';
import { diffWords, type DiffPart } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface Difference {
  path: string;
  base: string | null;
  head: string | null;
  count?: number;
}

export interface DifferencesWords {
  label: string;
  where: string;
  base: string;
  head: string;
  absent: string;
  places: (count: number) => string;
  none: string;
  removed: string;
  added: string;
}

export const DIFFERENCES_WORDS: DifferencesWords = {
  label: 'Differences',
  where: 'Where',
  base: 'Base',
  head: 'Head',
  absent: '(absent)',
  places: (count) => `(${count} places)`,
  none: 'No differences.',
  removed: 'Removed: ',
  added: 'Added: ',
};

export interface DifferencesProps {
  rows: Difference[];
  setAside?: string;
  words?: Partial<DifferencesWords>;
}

function Value({
  value,
  parts,
  side,
  words,
}: {
  value: string | null;
  parts: DiffPart[] | null;
  side: 'base' | 'head';
  words: DifferencesWords;
}) {
  if (value === null) return <span data-slot="differences-absent">{words.absent}</span>;
  if (parts === null) return <code data-slot="differences-value">{value}</code>;
  return (
    <code data-slot="differences-value">
      {parts.map((part, at) => {
        if (part.kind === 'same') return part.text;
        if (side === 'base' && part.kind === 'deleted')
          return (
            <del key={at} data-slot="differences-deleted">
              <span data-slot="differences-word" data-oriel-hidden="">
                {words.removed}
              </span>
              {part.text}
            </del>
          );
        if (side === 'head' && part.kind === 'inserted')
          return (
            <ins key={at} data-slot="differences-inserted">
              <span data-slot="differences-word" data-oriel-hidden="">
                {words.added}
              </span>
              {part.text}
            </ins>
          );
        return null;
      })}
    </code>
  );
}

function Row({ row, words }: { row: Difference; words: DifferencesWords }) {
  const parts = useMemo(
    () => (row.base === null || row.head === null ? null : diffWords(row.base, row.head)),
    [row.base, row.head],
  );
  return (
    <tr data-slot="differences-row">
      <th scope="row" data-slot="differences-path">
        <code>{row.path}</code>
        {(row.count ?? 1) > 1 && <span data-slot="differences-places"> {words.places(row.count!)}</span>}
      </th>
      <td data-slot="differences-base">
        <Value value={row.base} parts={parts} side="base" words={words} />
      </td>
      <td data-slot="differences-head">
        <Value value={row.head} parts={parts} side="head" words={words} />
      </td>
    </tr>
  );
}

export function Differences({ rows, setAside, words }: DifferencesProps) {
  const said = useWords('Differences', DIFFERENCES_WORDS, words);
  return (
    <div data-slot="differences" data-changed={rows.length > 0 || undefined}>
      {rows.length === 0 ? (
        <p data-slot="differences-none">{said.none}</p>
      ) : (
        <table data-slot="differences-table">
          <caption data-slot="differences-label" data-oriel-hidden="">
            {said.label}
          </caption>
          <thead>
            <tr>
              <th scope="col">{said.where}</th>
              <th scope="col">{said.base}</th>
              <th scope="col">{said.head}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, at) => (
              <Row key={`${row.path}-${at}`} row={row} words={said} />
            ))}
          </tbody>
        </table>
      )}
      {setAside && <p data-slot="differences-set-aside">{setAside}</p>}
    </div>
  );
}
