import { codeLinkOf } from '../../primitives/codeLink.ts';

export type PageTarget =
  { kind: 'page'; id: string } | { kind: 'file'; path: string; line?: number; end?: number };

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
  const link = codeLinkOf(href);
  return link === null ? null : { kind: 'file', ...link };
}
