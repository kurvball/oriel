import type { Element, Root as HastRoot } from 'hast';
import type { Blockquote, Paragraph, Root, RootContent, Text } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { toHast } from 'mdast-util-to-hast';
import { gfm } from 'micromark-extension-gfm';

export type Profile = 'safe' | 'full';

export const ALERT_TONES = ['note', 'tip', 'important', 'warning', 'caution'] as const;
export type AlertTone = (typeof ALERT_TONES)[number];

const FENCE = /^ {0,3}(`{3,}|~{3,})/;

export function splitBlocks(text: string): string[] {
  const blocks: string[] = [];
  let current: string[] = [];
  let fence: string | null = null;
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const opening = FENCE.exec(line)?.[1];
    if (opening && fence === null) fence = opening;
    else if (opening && fence !== null && opening[0] === fence[0] && opening.length >= fence.length)
      fence = null;
    if (fence === null && line.trim() === '' && current.length > 0) {
      blocks.push(current.join('\n'));
      current = [];
    } else if (fence !== null || line.trim() !== '') current.push(line);
  }
  if (current.length > 0) blocks.push(current.join('\n'));
  return blocks;
}

const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

function alertOf(node: Blockquote, titles: Record<AlertTone, string>): void {
  const first = node.children[0];
  if (first?.type !== 'paragraph') return;
  const text = first.children[0];
  if (text?.type !== 'text') return;
  const match = ALERT.exec(text.value);
  if (!match) return;
  const tone = match[1]!.toLowerCase() as AlertTone;
  text.value = text.value.slice(match[0].length).replace(/^\n/, '');
  if (text.value === '' && first.children.length === 1) node.children.shift();
  const title: Paragraph = {
    type: 'paragraph',
    data: { hProperties: { 'data-slot': 'markdown-alert-title' } },
    children: [{ type: 'text', value: titles[tone] }],
  };
  node.children.unshift(title);
  node.data = {
    hName: 'div',
    hProperties: { 'data-slot': 'markdown-alert', 'data-tone': tone, role: 'note' },
  };
}

function visit(nodes: RootContent[], profile: Profile, titles: Record<AlertTone, string>): RootContent[] {
  return nodes.map((node) => {
    if (node.type === 'html') return { type: 'text', value: node.value } satisfies Text;
    if (node.type === 'blockquote' && profile === 'full') alertOf(node, titles);
    if ('children' in node)
      (node as { children: RootContent[] }).children = visit(node.children as RootContent[], profile, titles);
    return node;
  });
}

export function treeOf(markdown: string, profile: Profile, titles: Record<AlertTone, string>): HastRoot {
  const full = profile === 'full';
  const root: Root = fromMarkdown(
    markdown,
    full ? { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] } : {},
  );
  root.children = visit(root.children, profile, titles);
  return toHast(root, { allowDangerousHtml: false }) as HastRoot;
}

export function codeOf(pre: Element): { code: string; language: string | undefined } {
  const code = pre.children.find(
    (child): child is Element => child.type === 'element' && child.tagName === 'code',
  );
  const classes = code?.properties.className;
  const language = (Array.isArray(classes) ? classes : [])
    .map(String)
    .find((name) => name.startsWith('language-'))
    ?.slice('language-'.length);
  const text = (code?.children ?? [])
    .map((child) => (child.type === 'text' ? child.value : ''))
    .join('')
    .replace(/\n$/, '');
  return { code: text, language };
}
