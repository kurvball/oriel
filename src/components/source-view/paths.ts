const LINE = /#L(\d+)(?:-L?\d+)?$/;

export const folderOf = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf('/')));

export function joinedIn(folder: string, href: string): { path: string; line?: number } | null {
  if (href === '' || /^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('#') || href.startsWith('//'))
    return null;
  const lined = LINE.exec(href);
  const parts = href.startsWith('/') ? [] : folder.split('/').filter((part) => part !== '');
  for (const part of href.split('#')[0]!.split('?')[0]!.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  if (parts.length === 0) return null;
  const path = parts.join('/');
  return lined === null ? { path } : { path, line: Number(lined[1]) };
}

export function linesOf(text: string): string[] {
  return text.replace(/\r?\n$/, '').split(/\r\n|\n|\r/);
}
