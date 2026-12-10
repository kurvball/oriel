import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronMark } from '../../primitives/icons.tsx';
import { placed } from '../../primitives/placed.ts';
import { useWords } from '../../primitives/words.tsx';
import { cleanPath, fileKey, foldersAbove, rowsOf, treeOf, type TreeFile, type TreeRow } from './tree.ts';

export interface FileTreeWords {
  label: string;
  changed: string;
  withheld: string;
  empty: string;
}

export const FILE_TREE_WORDS: FileTreeWords = {
  label: 'Files',
  changed: 'Changed',
  withheld: 'Withheld',
  empty: 'No files.',
};

export interface FileTreeProps {
  files: TreeFile[];
  current?: string;
  onFile: (path: string) => void;
  words?: Partial<FileTreeWords>;
}

export function FileTree({ files, current, onFile, words }: FileTreeProps) {
  const said = useWords('FileTree', FILE_TREE_WORDS, words);
  const root = useMemo(() => treeOf(files), [files]);
  const here = current === undefined ? undefined : cleanPath(current).path;
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(foldersAbove(here)));
  const [seen, setSeen] = useState(here);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const items = useRef(new Map<string, HTMLElement>());
  if (seen !== here) {
    setSeen(here);
    setChosen(undefined);
    const above = foldersAbove(here).filter((folder) => !open.has(folder));
    if (above.length > 0) setOpen(new Set([...open, ...above]));
  }
  const rows = useMemo(() => rowsOf(root, open), [root, open]);
  const mine = here === undefined ? undefined : fileKey(here);
  const active =
    rows.find((row) => row.key === chosen)?.key ?? rows.find((row) => row.key === mine)?.key ?? rows[0]?.key;

  if (rows.length === 0) return <p data-slot="file-tree-empty">{said.empty}</p>;

  const toggle = (path: string, to: boolean) => {
    const next = new Set(open);
    if (to) next.add(path);
    else next.delete(path);
    setOpen(next);
  };
  const go = (key: string | undefined) => {
    if (key === undefined) return;
    setChosen(key);
    items.current.get(key)?.focus();
  };
  const choose = (row: TreeRow) => {
    setChosen(row.key);
    if (row.folder) toggle(row.path, !open.has(row.path));
    else if (row.file) onFile(row.file.path);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>, row: TreeRow) => {
    const at = rows.indexOf(row);
    const expanded = row.folder && open.has(row.path);
    const moves: Record<string, () => void> = {
      ArrowDown: () => go(rows[at + 1]?.key),
      ArrowUp: () => go(rows[at - 1]?.key),
      Home: () => go(rows[0]?.key),
      End: () => go(rows.at(-1)?.key),
      ArrowRight: () => {
        if (row.folder && !expanded) toggle(row.path, true);
        else if (expanded) go(rows[at + 1]?.key);
      },
      ArrowLeft: () => {
        if (expanded) toggle(row.path, false);
        else go(row.parent);
      },
      Enter: () => choose(row),
      ' ': () => choose(row),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };
  return (
    <ul data-slot="file-tree" role="tree" aria-label={said.label}>
      {rows.map((row) => (
        <li
          key={row.key}
          ref={(element) => {
            placed({ '--oriel-file-tree-depth': String(row.depth) })(element);
            if (element) items.current.set(row.key, element);
            else items.current.delete(row.key);
          }}
          role="treeitem"
          data-slot="file-tree-item"
          data-folder={row.folder || undefined}
          data-changed={row.file?.changed || undefined}
          data-withheld={row.file?.withheld || undefined}
          aria-level={row.depth + 1}
          aria-setsize={row.size}
          aria-posinset={row.position}
          aria-expanded={row.folder ? open.has(row.path) : undefined}
          aria-selected={row.folder ? undefined : row.key === mine}
          tabIndex={row.key === active ? 0 : -1}
          onKeyDown={(event) => onKeyDown(event, row)}
          onFocus={() => setChosen(row.key)}
          onClick={() => choose(row)}
        >
          <span data-slot="file-tree-row">
            {row.folder && <ChevronMark />}
            <span data-slot="file-tree-name">{row.name}</span>
            {row.file?.changed && ' '}
            {row.file?.changed && (
              <span data-slot="file-tree-changed">
                <span data-oriel-hidden="">{said.changed}</span>
              </span>
            )}
            {row.file?.withheld && ' '}
            {row.file?.withheld && <span data-slot="file-tree-withheld">{said.withheld}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
