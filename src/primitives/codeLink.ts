export interface CodeLink {
  path: string;
  line?: number;
  end?: number;
}

const SCHEME = /^[a-z][a-z\d+.-]*:/i;
const LINES = /^L(\d+)(?:-L?(\d+))?$/;

function decoded(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

export const folderOf = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf('/')));

export function linesIn(hash: string): { line: number; end?: number } | null {
  const found = LINES.exec(hash);
  if (found === null) return null;
  const first = Number(found[1]);
  const last = found[2] === undefined ? first : Number(found[2]);
  const [line, end] = last < first ? [last, first] : [first, last];
  return end === line ? { line } : { line, end };
}

export function codeLinkOf(href: string, from?: string): CodeLink | null {
  const link = href.trim();
  if (link === '' || SCHEME.test(link) || /^[\\/]{2}/.test(link)) return null;
  const cut = link.indexOf('#');
  const target = (cut === -1 ? link : link.slice(0, cut)).split('?')[0]!.replace(/\\/g, '/');
  const lines = cut === -1 ? null : linesIn(link.slice(cut + 1));
  if (target === '') return from !== undefined && lines !== null ? { path: from, ...lines } : null;
  const parts = target.startsWith('/') || from === undefined ? [] : folderOf(from).split('/').filter(Boolean);
  for (const raw of target.split('/')) {
    const part = decoded(raw);
    if (part.includes('/') || part.includes('\\')) return null;
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  if (parts.length === 0) return null;
  return { path: parts.join('/'), ...lines };
}
