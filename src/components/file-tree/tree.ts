export interface TreeFile {
  path: string;
  changed?: boolean;
  withheld?: boolean;
}

export interface Folder {
  path: string;
  name: string;
  folders: Folder[];
  files: { name: string; file: TreeFile }[];
}

export interface TreeRow {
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

export const foldersAbove = (path: string | undefined): string[] => {
  if (!path) return [];
  const parts = path.split('/');
  return parts.slice(0, -1).map((_, at) => parts.slice(0, at + 1).join('/'));
};

function emptyFolder(path: string, name: string): Folder {
  return { path, name, folders: [], files: [] };
}

function folded(folder: Folder): Folder {
  let shown = folder;
  while (shown.files.length === 0 && shown.folders.length === 1) {
    const only = shown.folders[0]!;
    shown = { ...only, name: `${shown.name}/${only.name}` };
  }
  return {
    ...shown,
    folders: shown.folders.map(folded).sort((a, b) => collator.compare(a.name, b.name)),
    files: [...shown.files].sort((a, b) => collator.compare(a.name, b.name)),
  };
}

export function treeOf(files: TreeFile[]): Folder {
  const root = emptyFolder('', '');
  const folders = new Map<string, Folder>([['', root]]);
  for (const file of files) {
    const parts = file.path.split('/').filter((part) => part !== '');
    if (parts.length === 0) continue;
    let at = root;
    parts.slice(0, -1).forEach((part, index) => {
      const path = parts.slice(0, index + 1).join('/');
      let next = folders.get(path);
      if (!next) {
        next = emptyFolder(path, part);
        folders.set(path, next);
        at.folders.push(next);
      }
      at = next;
    });
    at.files.push({ name: parts.at(-1)!, file });
  }
  return {
    ...root,
    folders: root.folders.map(folded).sort((a, b) => collator.compare(a.name, b.name)),
    files: [...root.files].sort((a, b) => collator.compare(a.name, b.name)),
  };
}

export function rowsOf(root: Folder, open: ReadonlySet<string>): TreeRow[] {
  const rows: TreeRow[] = [];
  const visit = (folder: Folder, depth: number, parent: string | undefined) => {
    const size = folder.folders.length + folder.files.length;
    folder.folders.forEach((child, at) => {
      rows.push({ path: child.path, name: child.name, depth, parent, size, position: at + 1, folder: true });
      if (open.has(child.path)) visit(child, depth + 1, child.path);
    });
    folder.files.forEach((child, at) => {
      rows.push({
        path: child.file.path,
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
