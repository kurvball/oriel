import type { Element, Root as HastRoot } from 'hast';
import type { Blockquote, Paragraph, Root, RootContent, Text } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { toHast } from 'mdast-util-to-hast';
import { gfm } from 'micromark-extension-gfm';

export type Profile = 'safe' | 'full';

export const ALERT_TONES = ['note', 'tip', 'important', 'warning', 'caution'] as const;
export type AlertTone = (typeof ALERT_TONES)[number];

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const LIST_ITEM = /^\s{0,3}([-*+]|\d{1,9}[.)])\s/;
const DEFINITION = /^ {0,3}\[[^\]]+\]:\s*\S/;

function closes(line: string, fence: string): boolean {
  const match = FENCE.exec(line);
  return (
    match !== null && match[1]![0] === fence[0] && match[1]!.length >= fence.length && match[2]!.trim() === ''
  );
}

export interface Blocks {
  blocks: string[];
  definitions: string;
}

export function splitBlocks(text: string): string[] {
  return blocksOf(text).blocks;
}

function isDefinition(line: string): boolean {
  if (!DEFINITION.test(line) || /^ {0,3}\[\^/.test(line)) return false;
  const root = fromMarkdown(line);
  return root.children.length > 0 && root.children.every((node) => node.type === 'definition');
}

export function blocksOf(text: string): Blocks {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const nextFilled: (string | undefined)[] = Array.from({ length: lines.length });
  let later: string | undefined;
  for (let at = lines.length - 1; at >= 0; at -= 1) {
    nextFilled[at] = later;
    if (lines[at]!.trim() !== '') later = lines[at];
  }
  const blocks: string[] = [];
  const definitions: string[] = [];
  let current: string[] = [];
  let fence: string | null = null;
  let listed = false;
  lines.forEach((line, at) => {
    if (fence !== null) {
      current.push(line);
      if (closes(line, fence)) fence = null;
      return;
    }
    const opening = FENCE.exec(line);
    if (opening) {
      fence = opening[1]!;
      current.push(line);
      return;
    }
    if (line.trim() !== '') {
      if (isDefinition(line)) definitions.push(line);
      listed = LIST_ITEM.test(line) || (listed && /^\s/.test(line));
      current.push(line);
      return;
    }
    const next = nextFilled[at];
    const continues = next !== undefined && (/^\s/.test(next) || (listed && LIST_ITEM.test(next)));
    if (continues) {
      if (current.length > 0) current.push(line);
      return;
    }
    if (current.length > 0) blocks.push(current.join('\n'));
    current = [];
    listed = false;
  });
  if (current.length > 0) blocks.push(current.join('\n'));
  return { blocks, definitions: definitions.join('\n') };
}

const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(\n|$)/i;

function alertOf(node: Blockquote, titles: Record<AlertTone, string>): void {
  const first = node.children[0];
  if (first?.type !== 'paragraph') return;
  const text = first.children[0];
  if (text?.type !== 'text') return;
  const match = ALERT.exec(text.value);
  if (!match) return;
  const tone = match[1]!.toLowerCase() as AlertTone;
  text.value = text.value.slice(match[0].length);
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
    if (node.type === 'footnoteReference')
      return { type: 'text', value: `[^${node.label ?? node.identifier}]` } satisfies Text;
    if (node.type === 'footnoteDefinition') {
      const label: Text = { type: 'text', value: `[^${node.label ?? node.identifier}]: ` };
      const [first, ...rest] = node.children;
      const paragraph: Paragraph =
        first?.type === 'paragraph'
          ? { ...first, children: [label, ...first.children] }
          : { type: 'paragraph', children: [label] };
      return {
        type: 'blockquote',
        children: visit([paragraph, ...rest], profile, titles) as Blockquote['children'],
      } satisfies Blockquote;
    }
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
