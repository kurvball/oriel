import type { Element, Root as HastRoot } from 'hast';
import type { Blockquote, Nodes, Paragraph, Parents, Root, RootContent, Table, Text } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { toHast } from 'mdast-util-to-hast';
import { gfm } from 'micromark-extension-gfm';
import { bounded, closesFence, CUT_WINDOW, MOST_CELLS, MOST_LINES, opensFence } from './bounds.ts';

export type Profile = 'safe' | 'full';

export const ALERT_TONES = ['note', 'tip', 'important', 'warning', 'caution'] as const;
export type AlertTone = (typeof ALERT_TONES)[number];

const LIST_ITEM = /^\s{0,3}([-*+]|\d{1,9}[.)])\s/;
const DEFINITION = /^ {0,3}\[([^\]]+)\]:\s*\S/;
const LABEL = /\[((?:[^[\]\\]|\\.){1,999})\]/g;
const ALIGNED = /^:?-+:?$/;
const STARTS_BLOCK = /^\s{0,3}(#{1,6}(\s|$)|>|[-*+]\s|\d{1,9}[.)]\s|(`{3,}|~{3,}))/;

export interface Blocks {
  blocks: string[];
  sources: string[];
}

export function splitBlocks(text: string): string[] {
  return blocksOf(text).blocks;
}

const labelOf = (label: string): string =>
  label
    .replace(/[\t\n\r ]+/g, ' ')
    .trim()
    .toLowerCase()
    .toUpperCase();

function definitionOf(line: string): string | undefined {
  const label = DEFINITION.exec(line)?.[1];
  if (label === undefined || label.startsWith('^')) return undefined;
  const root = fromMarkdown(bounded(line));
  return root.children.length > 0 && root.children.every((node) => node.type === 'definition')
    ? labelOf(label)
    : undefined;
}

function referencedIn(block: string, definitions: Map<string, string>): string {
  if (definitions.size === 0) return '';
  const used = new Set<string>();
  for (const match of block.matchAll(LABEL)) {
    const line = definitions.get(labelOf(match[1]!));
    if (line !== undefined) used.add(line);
  }
  return [...used].join('\n');
}

const isDelimiter = (line: string): boolean =>
  line.includes('-') &&
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .every((cell) => ALIGNED.test(cell.trim()));

interface Cut {
  lines: string[];
  table: string[] | undefined;
}

function cutWhenLong(current: Cut, line: string, blocks: string[]): void {
  const long = current.lines.length >= MOST_LINES;
  const clean = !/^\s/.test(line) || current.lines.length >= MOST_LINES + CUT_WINDOW;
  if (long && clean) {
    blocks.push(current.lines.join('\n'));
    current.lines = current.table ? [...current.table] : [];
  }
  if (current.table && STARTS_BLOCK.test(line)) current.table = undefined;
  const previous = current.lines.at(-1);
  if (!current.table && previous?.includes('|') && isDelimiter(line)) current.table = [previous, line];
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
  const definitions = new Map<string, string>();
  const current: Cut = { lines: [], table: undefined };
  let fence: string | null = null;
  let listed = false;
  const flush = () => {
    if (current.lines.length > 0) blocks.push(current.lines.join('\n'));
    current.lines = [];
    current.table = undefined;
  };
  lines.forEach((line, at) => {
    if (fence !== null) {
      current.lines.push(line);
      if (closesFence(line, fence)) fence = null;
      return;
    }
    if (line.trim() !== '') cutWhenLong(current, line, blocks);
    const opening = opensFence(line);
    if (opening !== null) {
      fence = opening;
      current.lines.push(line);
      return;
    }
    if (line.trim() !== '') {
      const label = definitionOf(line);
      if (label !== undefined && !definitions.has(label)) definitions.set(label, line);
      listed = LIST_ITEM.test(line) || (listed && /^\s/.test(line));
      current.lines.push(line);
      return;
    }
    const next = nextFilled[at];
    const continues = next !== undefined && (/^\s/.test(next) || (listed && LIST_ITEM.test(next)));
    if (continues) {
      if (current.lines.length > 0) current.lines.push(line);
      return;
    }
    flush();
    listed = false;
  });
  flush();
  const sources = blocks.map((block) => {
    const used = referencedIn(block, definitions);
    return used ? `${block}\n\n${used}` : block;
  });
  return { blocks, sources };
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

function trimmed(table: Table): void {
  const width = table.align?.length ?? table.children[0]?.children.length ?? 0;
  if (width * table.children.length <= MOST_CELLS) return;
  table.align = null;
  for (const row of table.children) row.children = row.children.slice(0, width);
}

function footnoteOf(node: Extract<RootContent, { type: 'footnoteDefinition' }>): Blockquote {
  const label: Text = { type: 'text', value: `[^${node.label ?? node.identifier}]: ` };
  const [first, ...rest] = node.children;
  const paragraph: Paragraph =
    first?.type === 'paragraph'
      ? { ...first, children: [label, ...first.children] }
      : { type: 'paragraph', children: [label] };
  return { type: 'blockquote', children: [paragraph, ...rest] as Blockquote['children'] };
}

function swapped(node: RootContent): RootContent {
  if (node.type === 'html') return { type: 'text', value: node.value } satisfies Text;
  if (node.type === 'footnoteReference')
    return { type: 'text', value: `[^${node.label ?? node.identifier}]` } satisfies Text;
  if (node.type === 'footnoteDefinition') return footnoteOf(node);
  return node;
}

function visit(root: Root, profile: Profile, titles: Record<AlertTone, string>): void {
  const parents: Parents[] = [root];
  for (let parent = parents.pop(); parent !== undefined; parent = parents.pop()) {
    const children = parent.children as RootContent[];
    for (let at = 0; at < children.length; at += 1) {
      const node = swapped(children[at]!);
      children[at] = node;
      if (node.type === 'blockquote' && profile === 'full') alertOf(node, titles);
      if (node.type === 'table') trimmed(node);
      if ('children' in node) parents.push(node);
    }
  }
}

export function treeOf(markdown: string, profile: Profile, titles: Record<AlertTone, string>): HastRoot {
  const full = profile === 'full';
  const root: Root = fromMarkdown(
    bounded(markdown),
    full ? { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] } : {},
  );
  visit(root, profile, titles);
  return toHast(root, { allowDangerousHtml: false }) as HastRoot;
}

const SPACED = new Set(['paragraph', 'heading', 'listItem', 'blockquote', 'tableRow']);

export function plainText(markdown: string): string {
  const root = fromMarkdown(bounded(markdown), { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const parts: string[] = [];
  const nodes: (Nodes | '\n')[] = [root];
  for (let node = nodes.pop(); node !== undefined; node = nodes.pop()) {
    if (node === '\n') parts.push('\n');
    else if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code')
      parts.push(node.value);
    else if (node.type === 'image') parts.push(node.alt ?? '');
    else if (node.type === 'break') parts.push('\n');
    else if (node.type === 'tableCell') parts.push(' ');
    if (typeof node !== 'string' && 'children' in node) {
      if (SPACED.has(node.type)) nodes.push('\n');
      for (let at = node.children.length - 1; at >= 0; at -= 1) nodes.push(node.children[at]!);
    } else if (typeof node !== 'string' && node.type === 'code') parts.push('\n');
  }
  return parts
    .join('')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .join('\n');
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
