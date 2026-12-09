export type PageTarget = { kind: 'page'; id: string } | { kind: 'file'; path: string; line?: number };

const LINE = /#L(\d+)(?:-L?\d+)?$/;

const isPath = (href: string): boolean =>
  href !== '' && !/^[a-z][a-z\d+.-]*:/i.test(href) && !href.startsWith('/') && !href.startsWith('#');

function decoded(href: string): string {
  try {
    return decodeURIComponent(href);
  } catch {
    return href;
  }
}

export function targetOf(href: string, pages: ReadonlySet<string>): PageTarget | null {
  if (pages.has(href)) return { kind: 'page', id: href };
  const plain = decoded(href);
  if (pages.has(plain)) return { kind: 'page', id: plain };
  if (!isPath(plain)) return null;
  const lined = LINE.exec(plain);
  const path = (lined === null ? plain : plain.slice(0, lined.index)).replace(/^\.\//, '');
  if (path === '' || path.includes('#')) return null;
  return lined === null ? { kind: 'file', path } : { kind: 'file', path, line: Number(lined[1]) };
}
