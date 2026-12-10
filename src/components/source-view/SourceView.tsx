import { useMemo, useState } from 'react';
import { codeLinkOf } from '../../primitives/codeLink.ts';
import { HostProvider, useHost, type DrawLink, type Highlighted, type Host } from '../../primitives/host.tsx';
import {
  awayOf,
  described,
  fragmentOf,
  headingsOf,
  Tipped,
  useJump,
  worded,
} from '../../primitives/links.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useLatest } from '../../primitives/useLatest.ts';
import { useWords } from '../../primitives/words.tsx';
import { Markdown } from '../markdown/index.ts';
import { Code } from './code.tsx';
import { linesOf, markOf, type SourceNote } from './notes.ts';

export type { SourceNote } from './notes.ts';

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
  marked: (start: number, end: number) => string;
  noLine: (line: number) => string;
  pastCut: (line: number) => string;
  inSource: (line: number) => string;
  unhighlighted: string;
  moved: string;
  between: string;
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
  marked: (start, end) =>
    start === end ? `Marked: line ${start}.` : `Marked: lines ${start} to ${end}, from here.`,
  noLine: (line) => `This file has no line ${line}, so nothing is marked.`,
  pastCut: (line) => `Line ${line} is past the part of this file that was loaded.`,
  inSource: (line) => `Show the source to see line ${line}.`,
  unhighlighted: 'This file is too long to highlight, so it is shown plain.',
  moved: 'The lines this note names are outside the file, so it sits at the nearest line.',
  between: ' · ',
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
  end?: number;
  request?: number;
  truncated?: boolean;
  changed?: boolean;
  markdown?: boolean;
  source?: boolean;
  onSourceChange?: (source: boolean) => void;
  highlighted?: Highlighted;
  highlightUpTo?: number;
  allowImage?: (src: string) => boolean;
  onOpenFile?: (path: string, line?: number, end?: number) => void;
  onOpenLink?: (href: string) => void;
  words?: Partial<SourceViewWords>;
}

const HIGHLIGHT_MOST = 120_000;

const NO_IMAGES = (): boolean => false;

const NO_NOTES: SourceNote[] = [];

const NO_HEADINGS: ReadonlySet<string> = new Set();

export function SourceView({
  path,
  text,
  language,
  state = 'text',
  why,
  summary,
  notes = NO_NOTES,
  line,
  end,
  request,
  truncated = false,
  changed = false,
  markdown = false,
  source,
  onSourceChange,
  highlighted,
  highlightUpTo = HIGHLIGHT_MOST,
  allowImage = NO_IMAGES,
  onOpenFile,
  onOpenLink,
  words,
}: SourceViewProps) {
  const said = useWords('SourceView', SOURCE_VIEW_WORDS, words);
  const { highlighter } = useHost();
  const [sourceHere, setSourceHere] = useState(false);
  const asSource = source ?? sourceHere;
  const calls = useLatest({ onOpenFile, onOpenLink });
  const opensFiles = onOpenFile !== undefined;
  const opensLinks = onOpenLink !== undefined;
  const formatted = markdown && !truncated && !asSource;
  const headings = useMemo(
    () => (formatted && text !== undefined ? headingsOf(text) : NO_HEADINGS),
    [formatted, text],
  );
  const { holder, jump } = useJump();
  const drawLink = useMemo(
    (): DrawLink =>
      ({ href, title, children }) => {
        const asButton = (open: () => void) => (
          <Tipped title={title}>
            <button type="button" data-slot="source-view-link" onClick={open}>
              {children}
            </button>
          </Tipped>
        );
        const link = codeLinkOf(href, path);
        const fragment = fragmentOf(href)?.toLowerCase();
        const away = awayOf(href);
        if (link !== null && opensFiles)
          return asButton(() => calls.current.onOpenFile?.(link.path, link.line, link.end));
        if (link === null && fragment !== undefined && headings.has(fragment))
          return asButton(() => jump(fragment));
        if (link === null && away !== null && opensLinks)
          return asButton(() => calls.current.onOpenLink?.(away));
        return described(title) && worded(children) ? (
          <OrielTip content={title} look="note">
            <button type="button" data-slot="source-view-link-text">
              {children}
            </button>
          </OrielTip>
        ) : (
          <span data-slot="source-view-link-text">{children}</span>
        );
      },
    [path, opensFiles, opensLinks, headings, jump, calls],
  );
  const images = useMemo((): Partial<Host> => ({ allowImage }), [allowImage]);
  const shown = state === 'text' && text !== undefined;
  const reason =
    state === 'failed' ? said.failed(why ?? '') : state === 'text' ? said.empty : (why ?? said[state]);
  const coded = shown && !formatted && text !== '';
  const rows = useMemo(() => (coded ? linesOf(text ?? '') : []), [coded, text]);
  const mark = markOf(line, end, rows.length);
  const missed = coded && line !== undefined && mark === null;
  const past = missed && truncated && Number.isInteger(line) && (line ?? 0) > rows.length;
  const hidden = formatted && shown && text !== '' && line !== undefined;
  const long =
    coded &&
    !truncated &&
    !highlighted &&
    highlighter !== null &&
    language !== undefined &&
    (text ?? '').length > highlightUpTo;
  const about = summary || changed || truncated || (markdown && !truncated) || missed || long || hidden;
  return (
    <div data-slot="source-view" data-state={state} aria-busy={state === 'loading' || undefined}>
      {shown && about && (
        <div data-slot="source-view-about">
          {summary && (
            <div data-slot="source-view-summary">
              <Markdown text={summary} profile="safe" drawLink={drawLink} />
            </div>
          )}
          {changed && <p data-slot="source-view-changed">{said.changed}</p>}
          {truncated && <p data-slot="source-view-truncated">{said.truncated}</p>}
          {long && <p data-slot="source-view-unhighlighted">{said.unhighlighted}</p>}
          {missed && (
            <p data-slot="source-view-no-line">{past ? said.pastCut(line ?? 0) : said.noLine(line ?? 0)}</p>
          )}
          {hidden && <p data-slot="source-view-no-line">{said.inSource(line ?? 0)}</p>}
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
        <div ref={holder} data-slot="source-view-formatted">
          <HostProvider host={images}>
            <Markdown text={text} profile="full" drawLink={drawLink} />
          </HostProvider>
        </div>
      ) : (
        <Code
          path={path}
          text={text}
          rows={rows}
          language={long ? undefined : language}
          highlighted={highlighted}
          notes={notes}
          mark={mark}
          plain={truncated}
          request={request}
          said={said}
        />
      )}
    </div>
  );
}
