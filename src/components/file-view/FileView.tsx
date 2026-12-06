import { useId, type ReactNode } from 'react';
import { MarkedLines, pretty } from '../../primitives/lines.tsx';
import { useWords } from '../../primitives/words.tsx';
import type { TryMode } from '../try-frame/index.ts';
import { TryFailures, type TryBroke, type TryFailure } from '../try-failures/index.ts';

type Side = Exclude<TryMode, 'diff'>;
type Level = 2 | 3 | 4 | 5 | 6;

export interface FileOutput {
  file: string;
  layout?: string;
  columns?: string[];
  rows?: string[][];
  lines?: string[];
  json?: unknown;
  entries?: FileOutput[];
}

export interface FileViewWords {
  on: Record<Side, string>;
  input: string;
  row: string;
  missing: (file: string) => string;
  skipped: string;
  none: string;
  was: (value: string) => string;
  notRun: string;
  only: Record<Side, string>;
}

export const FILE_VIEW_WORDS: FileViewWords = {
  on: { base: 'On the base', head: 'On the head' },
  input: 'Input',
  row: 'Row',
  missing: (file) => `${file} wasn’t written.`,
  skipped: 'Not compared: it is set to be skipped.',
  none: 'It wrote nothing.',
  was: (value) => (value === '' ? 'was empty' : `was ${value}`),
  notRun: 'Not run yet.',
  only: { base: 'Only on the base: ', head: 'Only on the head: ' },
};

export interface FileViewProps {
  side: Side;
  title?: string;
  input?: ReactNode;
  outputs?: FileOutput[] | null;
  against?: FileOutput[] | null;
  failures?: TryFailure[];
  broke?: TryBroke | null;
  level?: Level;
  words?: Partial<FileViewWords>;
}

const deeper = (level: Level) => Math.min(level + 1, 6) as Level;

function Table({
  output,
  other,
  side,
  said,
  named,
}: {
  output: FileOutput & { columns: string[]; rows: string[][] };
  other: FileOutput | null;
  side: Side;
  said: FileViewWords;
  named: string;
}) {
  const lacks = (column: string) => other !== null && !(other.columns ?? []).includes(column);
  return (
    <div data-slot="file-view-table-box">
      <table data-slot="file-view-table" aria-labelledby={named}>
        <thead>
          <tr>
            <th scope="col" data-slot="file-view-row-number">
              {said.row}
            </th>
            {output.columns.map((column, at) => (
              <th key={at} scope="col" data-slot="file-view-column" data-only={lacks(column) || undefined}>
                {lacks(column) && <span data-oriel-hidden="">{said.only[side].trim()}</span>}
                {lacks(column) && ' '}
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {output.rows.map((row, at) => {
            const theirs = other?.rows?.[at];
            const alone = other !== null && theirs === undefined;
            return (
              <tr key={at} data-slot="file-view-row" data-only={alone || undefined}>
                <th scope="row" data-slot="file-view-row-number">
                  {alone && <span data-oriel-hidden="">{said.only[side].trim()}</span>}
                  {alone && ' '}
                  {at + 1}
                </th>
                {output.columns.map((column, place) => {
                  const where = other?.columns?.indexOf(column) ?? -1;
                  const was = where < 0 ? undefined : theirs?.[where];
                  const changed = was !== undefined && was !== row[place];
                  return (
                    <td
                      key={place}
                      data-slot="file-view-cell"
                      data-changed={changed || undefined}
                      data-only={lacks(column) || undefined}
                    >
                      {row[place] ?? ''}
                      {changed && ' '}
                      {changed && <span data-slot="file-view-was">{said.was(was)}</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Output({
  output,
  other,
  side,
  level,
  said,
}: {
  output: FileOutput;
  other: FileOutput | null;
  side: Side;
  level: Level;
  said: FileViewWords;
}) {
  const Heading = `h${level}` as const;
  const named = useId();
  const body =
    output.layout === 'missing' ? (
      <p data-slot="file-view-missing">{said.missing(output.file)}</p>
    ) : output.layout === 'skip' ? (
      <p data-slot="file-view-skipped">{said.skipped}</p>
    ) : output.rows && output.columns ? (
      <Table
        output={{ ...output, columns: output.columns, rows: output.rows }}
        other={other}
        side={side}
        said={said}
        named={named}
      />
    ) : output.entries ? (
      output.entries.map((entry, at) => (
        <Output
          key={`${entry.file}:${at}`}
          output={entry}
          other={
            other?.entries?.find((each) => each.file === entry.file) ?? (other ? { file: entry.file } : null)
          }
          side={side}
          level={deeper(level)}
          said={said}
        />
      ))
    ) : output.json !== undefined ? (
      <MarkedLines
        slot="file-view-text"
        text={pretty(output.json)}
        against={other ? (other.json === undefined ? '' : pretty(other.json)) : null}
        only={said.only[side]}
        json
      />
    ) : (
      <MarkedLines
        slot="file-view-text"
        text={(output.lines ?? []).join('\n')}
        against={other ? (other.lines ?? []).join('\n') : null}
        only={said.only[side]}
      />
    );
  return (
    <div data-slot="file-view-output" data-layout={output.layout}>
      <Heading id={named} data-slot="file-view-file">
        {output.file}
      </Heading>
      {body}
    </div>
  );
}

export function FileView({
  side,
  title,
  input,
  outputs,
  against,
  failures,
  broke,
  level = 3,
  words,
}: FileViewProps) {
  const said = useWords('FileView', FILE_VIEW_WORDS, words);
  const id = useId();
  const Heading = `h${level}` as const;
  return (
    <section data-slot="file-view" data-side={side} aria-labelledby={id}>
      <Heading id={id} data-slot="file-view-title">
        {title ?? said.on[side]}
      </Heading>
      {input && (
        <p data-slot="file-view-input">
          <span data-slot="file-view-input-label">{said.input}</span> {input}
        </p>
      )}
      <TryFailures failures={failures} broke={broke} level={deeper(level)} />
      {!outputs ? (
        <p data-slot="file-view-not-run">{said.notRun}</p>
      ) : outputs.length === 0 ? (
        <p data-slot="file-view-none">{said.none}</p>
      ) : (
        outputs.map((output, at) => (
          <Output
            key={`${output.file}:${at}`}
            output={output}
            other={
              against ? (against.find((each) => each.file === output.file) ?? { file: output.file }) : null
            }
            side={side}
            level={deeper(level)}
            said={said}
          />
        ))
      )}
    </section>
  );
}
