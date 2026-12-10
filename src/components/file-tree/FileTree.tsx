import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronMark } from '../../primitives/icons.tsx';
import { placed } from '../../primitives/placed.ts';
import { useWords } from '../../primitives/words.tsx';
import { foldersAbove, rowsOf, treeOf, type TreeFile, type TreeRow } from './tree.ts';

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
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(foldersAbove(current)));
  const [seen, setSeen] = useState(current);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const items = useRef(new Map<string, HTMLElement>());
  if (seen !== current) {
    setSeen(current);
    const above = foldersAbove(current).filter((folder) => !open.has(folder));
    if (above.length > 0) setOpen(new Set([...open, ...above]));
  }
  const rows = useMemo(() => rowsOf(root, open), [root, open]);
  const active =
    rows.find((row) => row.path === chosen)?.path ??
    rows.find((row) => row.path === current)?.path ??
    rows[0]?.path;

  if (files.length === 0) return <p data-slot="file-tree-empty">{said.empty}</p>;

  const toggle = (path: string, to: boolean) => {
    const next = new Set(open);
    if (to) next.add(path);
    else next.delete(path);
    setOpen(next);
  };
  const go = (path: string | undefined) => {
    if (path === undefined) return;
    setChosen(path);
    items.current.get(path)?.focus();
  };
  const choose = (row: TreeRow) => {
    setChosen(row.path);
    if (row.folder) toggle(row.path, !open.has(row.path));
    else onFile(row.path);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>, row: TreeRow) => {
    const at = rows.indexOf(row);
    const expanded = row.folder && open.has(row.path);
    const moves: Record<string, () => void> = {
      ArrowDown: () => go(rows[at + 1]?.path),
      ArrowUp: () => go(rows[at - 1]?.path),
      Home: () => go(rows[0]?.path),
      End: () => go(rows.at(-1)?.path),
      ArrowRight: () => {
        if (row.folder && !expanded) toggle(row.path, true);
        else if (expanded) go(rows[at + 1]?.path);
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
          key={row.path}
          ref={(element) => {
            placed({ '--oriel-file-tree-depth': String(row.depth) })(element);
            if (element) items.current.set(row.path, element);
            else items.current.delete(row.path);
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
          aria-selected={row.folder ? undefined : row.path === current}
          tabIndex={row.path === active ? 0 : -1}
          onKeyDown={(event) => onKeyDown(event, row)}
          onFocus={() => setChosen(row.path)}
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
