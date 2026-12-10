import GithubSlugger from 'github-slugger';
import type { Heading, Nodes } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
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

function walk(root: Nodes, visit: (node: Nodes) => boolean): void {
  const stack: Nodes[] = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (!visit(node) || !('children' in node)) continue;
    for (let at = node.children.length - 1; at >= 0; at -= 1) stack.push(node.children[at]!);
  }
}

function textOf(heading: Heading): string {
  let text = '';
  walk(heading, (node) => {
    if (node.type === 'text' || node.type === 'inlineCode') text += node.value;
    return true;
  });
  return text;
}

export function namesOf(headings: readonly string[]): string[] {
  const slugger = new GithubSlugger();
  return headings.map((heading) => slugger.slug(heading));
}

export function headingNamesOf(markdown: string): string[] {
  const headings: string[] = [];
  const root = fromMarkdown(markdown, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  walk(root, (node) => {
    if (node.type !== 'heading') return true;
    headings.push(textOf(node));
    return false;
  });
  return namesOf(headings);
}

export function useJump(names: readonly string[]): {
  holder: RefObject<HTMLDivElement | null>;
  jump: (name: string) => void;
} {
  const holder = useRef<HTMLDivElement | null>(null);
  const jump = useCallback(
    (name: string) => {
      const at = names.indexOf(name);
      if (at === -1) return;
      const heading = holder.current?.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6')[at];
      if (typeof heading?.scrollIntoView === 'function') heading.scrollIntoView({ block: 'start' });
    },
    [names],
  );
  return { holder, jump };
}
