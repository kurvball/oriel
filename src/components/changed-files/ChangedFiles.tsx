import { useId, useState } from 'react';
import { ChevronMark } from '../../primitives/icons.tsx';
import { useWords } from '../../primitives/words.tsx';
import { TextDiff, type TextDiffLayout } from '../text-diff/index.ts';

export type FileChangeKind = 'added' | 'changed' | 'removed' | 'renamed';

export interface ChangedFile {
  id?: string;
  path: string;
  change: FileChangeKind;
  from?: string;
  where?: string;
  why?: string[];
  base?: string | null;
  head?: string | null;
  binary?: boolean;
  large?: boolean;
}

export interface ChangedFilesWords {
  label: string;
  changes: Record<FileChangeKind, string>;
  from: (path: string) => string;
  why: (reasons: string[]) => string;
  binary: string;
  large: string;
  empty: string;
  gap: string;
  lines: (path: string) => string;
}

export const CHANGED_FILES_WORDS: ChangedFilesWords = {
  label: 'Changed files',
  changes: { added: 'Added', changed: 'Changed', removed: 'Removed', renamed: 'Renamed' },
  from: (path) => `from ${path}`,
  why: (reasons) => reasons.join(' · '),
  binary: 'It isn’t text, so there’s no diff to show.',
  large: 'It’s too long to show here.',
  empty: 'No files changed.',
  gap: ', ',
  lines: (path) => `The lines of ${path}`,
};

export interface ChangedFilesProps {
  files: ChangedFile[];
  open?: string[];
  onOpenChange?: (open: string[]) => void;
  layout?: TextDiffLayout;
  words?: Partial<ChangedFilesWords>;
}

function keysOf(files: ChangedFile[]): string[] {
  const seen = new Map<string, number>();
  return files.map((file) => {
    if (file.id !== undefined) return file.id;
    const count = (seen.get(file.path) ?? 0) + 1;
    seen.set(file.path, count);
    return count === 1 ? file.path : `${file.path}#${count}`;
  });
}

function Diff({
  file,
  layout,
  words,
}: {
  file: ChangedFile;
  layout: TextDiffLayout;
  words: ChangedFilesWords;
}) {
  if (file.binary) return <p data-slot="changed-files-note">{words.binary}</p>;
  if (file.large) return <p data-slot="changed-files-note">{words.large}</p>;
  return (
    <TextDiff
      base={file.base ?? null}
      head={file.head ?? null}
      layout={layout}
      words={{ lines: words.lines(file.path) }}
    />
  );
}

export function ChangedFiles({ files, open, onOpenChange, layout = 'lines', words }: ChangedFilesProps) {
  const said = useWords('ChangedFiles', CHANGED_FILES_WORDS, words);
  const id = useId();
  const [own, setOwn] = useState<string[]>([]);
  const opened = open ?? own;
  const change = (next: string[]) => {
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  if (files.length === 0) return <p data-slot="changed-files-empty">{said.empty}</p>;
  const keys = keysOf(files);
  return (
    <ul data-slot="changed-files" aria-label={said.label}>
      {files.map((file, at) => {
        const key = keys[at]!;
        const isOpen = opened.includes(key);
        const diffId = `${id}-${at}`;
        return (
          <li
            key={key}
            data-slot="changed-files-file"
            data-change={file.change}
            data-binary={file.binary || undefined}
            data-large={file.large || undefined}
          >
            <button
              type="button"
              data-slot="changed-files-toggle"
              aria-expanded={isOpen}
              aria-controls={diffId}
              onClick={() => change(isOpen ? opened.filter((each) => each !== key) : [...opened, key])}
            >
              <ChevronMark />
              <span data-slot="changed-files-names">
                <span data-slot="changed-files-path">{file.path}</span>
                {file.from && (
                  <>
                    {' '}
                    <span data-slot="changed-files-from">{said.from(file.from)}</span>
                  </>
                )}
                {file.why && file.why.length > 0 && (
                  <>
                    <span data-oriel-hidden="">{said.gap}</span>
                    <span data-slot="changed-files-why">{said.why(file.why)}</span>
                  </>
                )}
              </span>{' '}
              <span data-slot="changed-files-change">{said.changes[file.change]}</span>
              {file.where && (
                <>
                  {' '}
                  <span data-slot="changed-files-where">{file.where}</span>
                </>
              )}
            </button>
            <div data-slot="changed-files-diff" id={diffId} hidden={!isOpen}>
              {isOpen && <Diff file={file} layout={layout} words={said} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
