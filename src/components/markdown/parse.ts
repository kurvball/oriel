import type { Element, Root as HastRoot } from 'hast';
import type {
  Blockquote,
  Definition,
  ImageReference,
  LinkReference,
  List,
  Nodes,
  Paragraph,
  Parents,
  Root,
  RootContent,
  Table,
  Text,
} from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { defaultHandlers, toHast, type Handlers, type State } from 'mdast-util-to-hast';
import { bounded, MOST_CELLS, MOST_LINES } from './bounds.ts';
import { flowOf, isListed, isSettled, read } from './flow.ts';
import { syntaxOf } from './syntax.ts';

export type Profile = 'safe' | 'full';

export const ALERT_TONES = ['note', 'tip', 'important', 'warning', 'caution'] as const;
export type AlertTone = (typeof ALERT_TONES)[number];

const LIST_ITEM = /^\s{0,3}([-*+]|\d{1,9}[.)])\s/;
const DEFINITION = /^ {0,3}\[([^\]]+)\]:/;
const LABEL = /\[((?:[^[\]\\]|\\.){1,999})\]/g;
const BLANK = /^[ \t]*$/;

const FULL = { extensions: syntaxOf(true), mdastExtensions: [gfmFromMarkdown()] };
const SAFE = { extensions: syntaxOf(false) };

export interface Piece {
  source: string;
  path: string;
  spread: boolean;
}

export interface Target {
  url: string;
  title: string | null | undefined;
}

export interface Blocks {
  blocks: string[];
  groups: Piece[][];
  definitions: Map<string, Target>;
}

interface Draft {
  lines: string[];
  path: string;
  spread: boolean;
}

interface Named {
  label: string;
  url: string;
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

function hashOf(text: string): string {
  let first = 0x811c9dc5;
  let second = 0x9747b28c;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ code, 0x5bd1e995);
  }
  return (first >>> 0).toString(36) + (second >>> 0).toString(36);
}

function definitionOf(lines: string[], at: number): Definition | undefined {
  const label = DEFINITION.exec(lines[at]!)?.[1];
  if (label === undefined || label.startsWith('^')) return undefined;
  const [first] = fromMarkdown(lines.slice(at, at + 3).join('\n'), SAFE).children;
  return first?.type === 'definition' ? first : undefined;
}

function standInsOf(text: string, named: Map<string, Named>): string[] {
  if (named.size === 0) return [];
  const used = new Set<string>();
  for (const match of text.matchAll(LABEL)) {
    const known = named.get(labelOf(match[1]!));
    if (known !== undefined) used.add(`[${known.label}]: ${known.url}`);
  }
  return [...used];
}

export function blocksOf(text: string): Blocks {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const nextFilled: (string | undefined)[] = Array.from({ length: lines.length });
  let later: string | undefined;
  for (let at = lines.length - 1; at >= 0; at -= 1) {
    nextFilled[at] = later;
    if (!BLANK.test(lines[at]!)) later = lines[at];
  }
  const drafts: { pieces: Draft[]; settled: boolean }[] = [];
  const definitions = new Map<string, Target>();
  const named = new Map<string, Named>();
  let flow = flowOf();
  let pieces: Draft[] = [];
  let piece: Draft = { lines: [], path: '', spread: false };
  let defining = false;
  let carried = 0;
  const flush = () => {
    if (piece.lines.length > 0) pieces.push(piece);
    if (pieces.length > 0) drafts.push({ pieces, settled: isSettled(flow) });
    pieces = [];
    piece = { lines: [], path: '', spread: false };
    flow = flowOf();
    defining = false;
    carried = 0;
  };
  lines.forEach((line, at) => {
    if (BLANK.test(line) && isSettled(flow)) {
      read(flow, line);
      defining = false;
      carried = 0;
      const next = nextFilled[at];
      const continues = next !== undefined && (/^\s/.test(next) || (isListed(flow) && LIST_ITEM.test(next)));
      if (!continues) flush();
      else if (piece.lines.length > 0) piece.lines.push(line);
      return;
    }
    const fresh = defining || flow.leaf?.kind !== 'paragraph';
    const reading = read(flow, line);
    if (reading.cut && piece.lines.length >= MOST_LINES) {
      pieces.push(piece);
      piece = { lines: [], path: reading.cut.path, spread: reading.cut.spread };
    }
    piece.lines.push(reading.line ?? line);
    if (carried > 0) {
      carried -= 1;
      return;
    }
    const definition =
      fresh && reading.kind === 'flow' && reading.line === null ? definitionOf(lines, at) : undefined;
    defining = definition !== undefined;
    carried = (definition?.position?.end.line ?? 1) - 1;
    if (definition === undefined || named.has(definition.identifier.toUpperCase())) return;
    const url = `#${hashOf(`${definition.url}\u0000${definition.title ?? ''}`)}`;
    definitions.set(url, { url: definition.url, title: definition.title });
    named.set(definition.identifier.toUpperCase(), { label: definition.label ?? definition.identifier, url });
  });
  flush();
  const blocks = drafts.map((draft) => draft.pieces.map((each) => each.lines.join('\n')).join('\n'));
  const groups = drafts.map((draft) =>
    draft.pieces.map((each, at) => {
      const source = each.lines.join('\n');
      const standIns = draft.settled || at < draft.pieces.length - 1 ? standInsOf(source, named) : [];
      return {
        source: standIns.length > 0 ? `${source}\n\n${standIns.join('\n')}` : source,
        path: each.path,
        spread: each.spread,
      };
    }),
  );
  return { blocks, groups, definitions };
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

function visit(root: Root, titles: Record<AlertTone, string> | null): void {
  const parents: Parents[] = [root];
  for (let parent = parents.pop(); parent !== undefined; parent = parents.pop()) {
    const children = parent.children as RootContent[];
    for (let at = 0; at < children.length; at += 1) {
      const node = swapped(children[at]!);
      children[at] = node;
      if (node.type === 'blockquote' && titles) alertOf(node, titles);
      if (node.type === 'table') trimmed(node);
      if ('children' in node) parents.push(node);
    }
  }
}

function append(into: Parents, nodes: readonly RootContent[], from = 0): void {
  const children = into.children as RootContent[];
  for (let at = from; at < nodes.length; at += 1) children.push(nodes[at]!);
}

function joined(into: Parents, nodes: readonly RootContent[], path: string, spread: boolean): void {
  const kind = path[0] === 'q' ? 'blockquote' : 'list';
  const last = into.children.at(-1);
  const first = nodes[0];
  if (path === '' || last?.type !== kind || first?.type !== kind) {
    append(into, nodes);
    return;
  }
  if (last.type === 'list' && first.type === 'list') {
    append(last, first.children);
    last.spread = Boolean(last.spread || first.spread || spread);
  } else if (last.type === 'blockquote' && first.type === 'blockquote') {
    joined(last, first.children, path.slice(1), spread);
  }
  append(into, nodes, 1);
}

function rootOf(pieces: readonly Piece[], full: boolean, definitions: ReadonlyMap<string, Target>): Root {
  const root: Root = { type: 'root', children: [] };
  const kept: Definition[] = [];
  for (const piece of pieces) {
    const parsed = fromMarkdown(bounded(piece.source), full ? FULL : SAFE);
    const nodes = parsed.children.filter((node) => {
      if (node.type !== 'definition') return true;
      const target = definitions.get(node.url);
      if (target) Object.assign(node, target);
      kept.push(node);
      return false;
    });
    joined(root, nodes, piece.path, piece.spread);
  }
  append(root, kept);
  return root;
}

const LOOSE: List = { type: 'list', spread: true, children: [] };
const TIGHT: List = { type: 'list', spread: false, children: [] };
const looseness = new WeakMap<List, boolean>();

function isLoose(list: List): boolean {
  const known = looseness.get(list);
  if (known !== undefined) return known;
  const loose = Boolean(list.spread) || list.children.some((item) => item.spread ?? item.children.length > 1);
  looseness.set(list, loose);
  return loose;
}

const MOST_ADDRESSES = 1000;
const addresses = new Map<string, string>();

function addressOf(state: State, url: string): string {
  const known = addresses.get(url);
  if (known !== undefined) return known;
  if (addresses.size >= MOST_ADDRESSES) addresses.clear();
  const address = String(defaultHandlers.link(state, { type: 'link', url, children: [] }).properties.href);
  addresses.set(url, address);
  return address;
}

function referenced(state: State, node: LinkReference | ImageReference, made: Element): Element {
  state.patch(node, made);
  return state.applyData(node, made);
}

const HANDLERS: Partial<Handlers> = {
  listItem: (state, node, parent) =>
    defaultHandlers.listItem(
      state,
      node,
      parent?.type === 'list' ? (isLoose(parent) ? LOOSE : TIGHT) : parent,
    ),
  linkReference: (state, node) => {
    const definition = state.definitionById.get(String(node.identifier).toUpperCase());
    if (!definition) return defaultHandlers.linkReference(state, node);
    return referenced(state, node, {
      type: 'element',
      tagName: 'a',
      properties: {
        href: addressOf(state, definition.url || ''),
        ...(typeof definition.title === 'string' && { title: definition.title }),
      },
      children: state.all(node),
    });
  },
  imageReference: (state, node) => {
    const definition = state.definitionById.get(String(node.identifier).toUpperCase());
    if (!definition) return defaultHandlers.imageReference(state, node);
    return referenced(state, node, {
      type: 'element',
      tagName: 'img',
      properties: {
        src: addressOf(state, definition.url || ''),
        alt: node.alt,
        ...(typeof definition.title === 'string' && { title: definition.title }),
      },
      children: [],
    });
  },
};

export function treeOf(
  pieces: readonly Piece[],
  profile: Profile,
  titles: Record<AlertTone, string>,
  definitions: ReadonlyMap<string, Target>,
): HastRoot {
  const full = profile === 'full';
  const root = rootOf(pieces, full, definitions);
  visit(root, full ? titles : null);
  return toHast(root, { allowDangerousHtml: false, handlers: HANDLERS }) as HastRoot;
}

const SPACED = new Set(['paragraph', 'heading', 'listItem', 'blockquote', 'tableRow']);

function wordsOf(root: Root, parts: string[]): void {
  const nodes: (Nodes | '\n')[] = [root];
  for (let node = nodes.pop(); node !== undefined; node = nodes.pop()) {
    if (node === '\n') parts.push('\n');
    else if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code')
      parts.push(node.value);
    else if (node.type === 'image' || node.type === 'imageReference') parts.push(node.alt ?? '');
    else if (node.type === 'break') parts.push('\n');
    else if (node.type === 'tableCell') parts.push(' ');
    if (typeof node !== 'string' && 'children' in node) {
      if (SPACED.has(node.type)) nodes.push('\n');
      for (let at = node.children.length - 1; at >= 0; at -= 1) nodes.push(node.children[at]!);
    } else if (typeof node !== 'string' && node.type === 'code') parts.push('\n');
  }
}

export function plainText(markdown: string): string {
  const { groups, definitions } = blocksOf(markdown);
  const parts: string[] = [];
  for (const pieces of groups) {
    const root = rootOf(pieces, true, definitions);
    visit(root, null);
    wordsOf(root, parts);
    parts.push('\n');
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
