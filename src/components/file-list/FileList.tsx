import type { FileChange, FileEntry } from '../../core/index.ts';
import { useHost } from '../../primitives/host.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface FileListWords {
  label: string;
  changes: Record<FileChange, string>;
  empty: string;
  open: (path: string, change: string) => string;
}

export const FILE_LIST_WORDS: FileListWords = {
  label: 'Files',
  changes: { added: 'Added', changed: 'Changed', removed: 'Removed', read: 'Read' },
  empty: 'No files.',
  open: (path, change) => `Open ${path}, ${change.toLowerCase()}`,
};

export interface FileListProps {
  files: FileEntry[];
  words?: Partial<FileListWords>;
}

const nameOf = (path: string) => path.split(/[\\/]/).at(-1) ?? path;
const folderOf = (path: string) => path.slice(0, Math.max(0, path.length - nameOf(path).length));

export function FileList({ files, words }: FileListProps) {
  const said = useWords('FileList', FILE_LIST_WORDS, words);
  const { openFile } = useHost();
  if (files.length === 0) return <p data-slot="file-list-empty">{said.empty}</p>;
  return (
    <ul data-slot="file-list" aria-label={said.label}>
      {files.map((file) => {
        const parts = (
          <>
            <span data-slot="file-list-change">{said.changes[file.change]}</span>{' '}
            <span data-slot="file-list-folder">{folderOf(file.path)}</span>
            <span data-slot="file-list-name">{nameOf(file.path)}</span>
          </>
        );
        return (
          <li key={`${file.change}:${file.path}`} data-slot="file-list-item" data-change={file.change}>
            {openFile && file.change !== 'removed' ? (
              <button
                type="button"
                data-slot="file-list-open"
                aria-label={said.open(file.path, said.changes[file.change])}
                onClick={() => openFile(file.path)}
              >
                {parts}
              </button>
            ) : (
              parts
            )}
          </li>
        );
      })}
    </ul>
  );
}
