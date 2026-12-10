import { Children, useCallback, useRef, type ReactNode, type RefObject } from 'react';
import { safeHref } from './host.tsx';
import { OrielTip, type OrielTipProps } from './popups.tsx';

export const described = (title: string | undefined): title is string => (title ?? '').trim() !== '';

export const worded = (children: ReactNode): boolean =>
  Children.toArray(children).some((child) => child !== '');

export function Tipped({ title, children }: { title?: string; children: OrielTipProps['children'] }) {
  return described(title) ? (
    <OrielTip content={title} look="note">
      {children}
    </OrielTip>
  ) : (
    children
  );
}

export function fragmentOf(href: string): string | null {
  const link = href.trim();
  if (!link.startsWith('#') || link.length === 1) return null;
  try {
    return decodeURIComponent(link.slice(1));
  } catch {
    return link.slice(1);
  }
}

export function awayOf(href: string): string | null {
  const link = href.trim();
  if (!/^[a-z][a-z\d+.-]*:/i.test(link) && !/^[\\/]{2}/.test(link)) return null;
  return safeHref(link);
}

export const slugOf = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');

const unique = (slug: string, counts: Map<string, number>): string => {
  const seen = counts.get(slug) ?? 0;
  counts.set(slug, seen + 1);
  return seen === 0 ? slug : `${slug}-${seen}`;
};

const plain = (text: string): string =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/(^|[^\p{L}\p{N}])_+(?=\S)/gu, '$1')
    .replace(/(\S)_+(?=$|[^\p{L}\p{N}])/gu, '$1');

const ATX = /^ {0,3}#{1,6}(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const SETEXT = /^ {0,3}(?:=+|-+)[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const BLOCK = /^ {0,3}(?:[>*+-]|\d+[.)]|#)/;

export function headingsOf(markdown: string): Set<string> {
  const counts = new Map<string, number>();
  const found = new Set<string>();
  let fence: string | null = null;
  let before = '';
  for (const line of markdown.split(/\r\n|\n|\r/)) {
    const fenced = FENCE.exec(line);
    if (fence !== null) {
      if (fenced !== null && fenced[1]!.startsWith(fence)) fence = null;
      before = '';
      continue;
    }
    if (fenced !== null) {
      fence = fenced[1]!;
      before = '';
      continue;
    }
    const atx = ATX.exec(line);
    if (atx !== null) found.add(unique(slugOf(plain(atx[1] ?? '')), counts));
    else if (SETEXT.test(line) && before.trim() !== '' && !BLOCK.test(before))
      found.add(unique(slugOf(plain(before)), counts));
    before = atx === null ? line : '';
  }
  return found;
}

export function useJump(): { holder: RefObject<HTMLDivElement | null>; jump: (slug: string) => void } {
  const holder = useRef<HTMLDivElement | null>(null);
  const jump = useCallback((slug: string) => {
    const counts = new Map<string, number>();
    for (const heading of holder.current?.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6') ?? []) {
      if (unique(slugOf(heading.textContent ?? ''), counts) !== slug) continue;
      if (typeof heading.scrollIntoView === 'function') heading.scrollIntoView({ block: 'start' });
      return;
    }
  }, []);
  return { holder, jump };
}
