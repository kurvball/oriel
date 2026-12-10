export interface TreeFile {
  path: string;
  changed?: boolean;
  withheld?: boolean;
}

export interface Folder {
  path: string;
  name: string;
  folders: Folder[];
  files: { name: string; path: string; file: TreeFile }[];
}

export interface TreeRow {
  key: string;
  path: string;
  name: string;
  depth: number;
  parent?: string;
  size: number;
  position: number;
  folder: boolean;
  file?: TreeFile;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export const folderKey = (path: string): string => `d:${path}`;

export const fileKey = (path: string): string => `f:${path}`;

export function cleanPath(path: string): { path: string; folder: boolean } {
  const slashed = path.trim().replace(/\\/g, '/');
  const parts: string[] = [];
  for (const part of slashed.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return { path: parts.join('/'), folder: slashed.endsWith('/') };
}

export const foldersAbove = (path: string | undefined): string[] => {
  if (!path) return [];
  const parts = path.split('/');
  return parts.slice(0, -1).map((_, at) => parts.slice(0, at + 1).join('/'));
};

function emptyFolder(path: string, name: string): Folder {
  return { path, name, folders: [], files: [] };
}

const byName = (a: { name: string }, b: { name: string }): number => collator.compare(a.name, b.name);

function folded(folder: Folder): Folder {
  let shown = folder;
  while (shown.files.length === 0 && shown.folders.length === 1) {
    const only = shown.folders[0]!;
    shown = { ...only, name: `${shown.name}/${only.name}` };
  }
  return { ...shown, folders: shown.folders.map(folded).sort(byName), files: [...shown.files].sort(byName) };
}

export function treeOf(files: TreeFile[]): Folder {
  const root = emptyFolder('', '');
  const folders = new Map<string, Folder>([['', root]]);
  const seen = new Set<string>();
  const folderAt = (parts: string[]): Folder => {
    let at = root;
    parts.forEach((part, index) => {
      const path = parts.slice(0, index + 1).join('/');
      let next = folders.get(path);
      if (!next) {
        next = emptyFolder(path, part);
        folders.set(path, next);
        at.folders.push(next);
      }
      at = next;
    });
    return at;
  };
  for (const file of files) {
    const { path, folder } = cleanPath(file.path);
    if (path === '') continue;
    const parts = path.split('/');
    if (folder) {
      folderAt(parts);
      continue;
    }
    if (seen.has(path)) continue;
    seen.add(path);
    folderAt(parts.slice(0, -1)).files.push({ name: parts.at(-1)!, path, file });
  }
  return { ...root, folders: root.folders.map(folded).sort(byName), files: [...root.files].sort(byName) };
}

export function rowsOf(root: Folder, open: ReadonlySet<string>): TreeRow[] {
  const rows: TreeRow[] = [];
  const visit = (folder: Folder, depth: number, parent: string | undefined) => {
    const size = folder.folders.length + folder.files.length;
    folder.folders.forEach((child, at) => {
      rows.push({
        key: folderKey(child.path),
        path: child.path,
        name: child.name,
        depth,
        parent,
        size,
        position: at + 1,
        folder: true,
      });
      if (open.has(child.path)) visit(child, depth + 1, folderKey(child.path));
    });
    folder.files.forEach((child, at) => {
      rows.push({
        key: fileKey(child.path),
        path: child.path,
        name: child.name,
        depth,
        parent,
        size,
        position: folder.folders.length + at + 1,
        folder: false,
        file: child.file,
      });
    });
  };
  visit(root, 0, undefined);
  return rows;
}
