const TAB = 4;
const MOST_PATH = 32;

type Box = { kind: 'quote' } | { kind: 'item'; width: number; marker: string } | { kind: 'note' };

type Leaf =
  | { kind: 'paragraph'; last: string }
  | { kind: 'table' }
  | { kind: 'code' }
  | { kind: 'fence'; marker: string }
  | { kind: 'html'; end: readonly string[] | null }
  | null;

export interface Flow {
  open: Box[];
  leaf: Leaf;
  blank: boolean;
  quote: number;
  other: number;
}

export type LineKind = 'blank' | 'flow' | 'code' | 'fence' | 'html';

export interface Cut {
  path: string;
  spread: boolean;
}

export interface Reading {
  kind: LineKind;
  line: string | null;
  cut: Cut | null;
}

interface Cursor {
  text: string;
  at: number;
  column: number;
  extra: number;
}

const ATX = /#{1,6}(?=[ \t]|$)/y;
const BREAK = /([*_-])(?:[ \t]*\1){2,}[ \t]*$/y;
const UNDERLINE = /(?:=+|-+)[ \t]*$/y;
const ITEM = /(?:[-*+]|(\d{1,9})[.)])(?=[ \t]|$)/y;
const FENCE = /(`{3,}|~{3,})(.*)$/y;
const NOTE = /\[\^[^\]\s]{1,999}\]:/y;
const CLOSING = /(`{3,}|~{3,})[ \t]*$/y;
const ALIGNED = /^:?-+:?$/;

const HTML_RAW = /<(?:script|pre|style|textarea)(?=[\s>]|$)/iy;
const HTML_NAMES = new Set(
  'address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li link main menu menuitem nav noframes ol optgroup option p param search section summary table tbody td tfoot th thead title tr track ul'.split(
    ' ',
  ),
);
const HTML_NAME = /<\/?([A-Za-z][A-Za-z0-9]*)(?=[\s>]|\/>|$)/y;

const matches = (pattern: RegExp, text: string, at: number): RegExpExecArray | null => {
  pattern.lastIndex = at;
  return pattern.exec(text);
};

export const flowOf = (): Flow => ({ open: [], leaf: null, blank: false, quote: Infinity, other: Infinity });

export const isDelimiter = (line: string): boolean =>
  line.includes('-') &&
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .every((cell) => ALIGNED.test(cell.trim()));

function widthOf(cursor: Cursor): { width: number; first: number } {
  let width = cursor.extra;
  let column = cursor.column;
  let at = cursor.at;
  while (at < cursor.text.length) {
    const char = cursor.text[at];
    if (char === ' ') {
      width += 1;
      column += 1;
    } else if (char === '\t') {
      const stop = TAB - (column % TAB);
      width += stop;
      column += stop;
    } else break;
    at += 1;
  }
  return { width, first: at };
}

function skip(cursor: Cursor, columns: number): void {
  let left = columns;
  const spare = Math.min(left, cursor.extra);
  cursor.extra -= spare;
  left -= spare;
  while (left > 0 && cursor.at < cursor.text.length) {
    const char = cursor.text[cursor.at];
    if (char === ' ') {
      left -= 1;
      cursor.column += 1;
    } else if (char === '\t') {
      const stop = TAB - (cursor.column % TAB);
      cursor.column += stop;
      if (stop > left) cursor.extra = stop - left;
      left = Math.max(0, left - stop);
    } else break;
    cursor.at += 1;
  }
}

function step(cursor: Cursor, characters: number): void {
  cursor.at += characters;
  cursor.column += characters;
  cursor.extra = 0;
}

function isBlank(text: string, from: number): boolean {
  let at = from;
  while (text[at] === ' ' || text[at] === '\t') at += 1;
  return at >= text.length;
}

function push(flow: Flow, box: Box): void {
  if (box.kind === 'quote') flow.quote = Math.min(flow.quote, flow.open.length);
  else flow.other = Math.min(flow.other, flow.open.length);
  flow.open.push(box);
  flow.leaf = null;
}

function isTag(text: string, from: number): boolean {
  let at = from + 1;
  const closing = text[at] === '/';
  if (closing) at += 1;
  if (!/[A-Za-z]/.test(text[at] ?? '')) return false;
  while (/[A-Za-z0-9-]/.test(text[at] ?? '')) at += 1;
  const space = () => {
    const start = at;
    while (/[ \t]/.test(text[at] ?? '')) at += 1;
    return at > start;
  };
  if (closing) {
    space();
    return text[at] === '>' && isBlank(text, at + 1);
  }
  for (;;) {
    const spaced = space();
    if (text[at] === '>') return isBlank(text, at + 1);
    if (text[at] === '/') return text[at + 1] === '>' && isBlank(text, at + 2);
    if (!spaced || !/[A-Za-z_:]/.test(text[at] ?? '')) return false;
    while (/[A-Za-z0-9_.:-]/.test(text[at] ?? '')) at += 1;
    const before = at;
    space();
    if (text[at] !== '=') {
      at = before;
      continue;
    }
    at += 1;
    space();
    const quote = text[at];
    if (quote === '"' || quote === "'") {
      const end = text.indexOf(quote, at + 1);
      if (end < 0) return false;
      at = end + 1;
    } else {
      const start = at;
      while (at < text.length && !/[\s"'=<>`]/.test(text[at]!)) at += 1;
      if (at === start) return false;
    }
  }
}

const RAW_ENDS = ['</script>', '</pre>', '</style>', '</textarea>'];

function endsHtml(ends: readonly string[] | null, text: string): boolean {
  if (ends === null) return false;
  const lower = text.toLowerCase();
  return ends.some((end) => lower.includes(end));
}

function htmlOf(text: string, at: number, paragraph: boolean): Leaf | undefined {
  if (text[at] !== '<') return undefined;
  if (matches(HTML_RAW, text, at)) return { kind: 'html', end: RAW_ENDS };
  if (text.startsWith('<!--', at)) return { kind: 'html', end: ['-->'] };
  if (text.startsWith('<?', at)) return { kind: 'html', end: ['?>'] };
  if (text.startsWith('<![CDATA[', at)) return { kind: 'html', end: [']]>'] };
  if (/[A-Za-z]/.test(text[at + 2] ?? '') && text[at + 1] === '!') return { kind: 'html', end: ['>'] };
  const name = matches(HTML_NAME, text, at)?.[1];
  if (name !== undefined && HTML_NAMES.has(name.toLowerCase())) return { kind: 'html', end: null };
  if (!paragraph && isTag(text, at)) return { kind: 'html', end: null };
  return undefined;
}

function startsBlock(text: string, at: number, width: number, inItem: boolean): boolean {
  if (width >= 4) return false;
  const char = text[at];
  if (char === '>' || matches(ATX, text, at) || matches(BREAK, text, at)) return true;
  const fence = matches(FENCE, text, at);
  if (fence && !(fence[1]![0] === '`' && fence[2]!.includes('`'))) return true;
  if (htmlOf(text, at, true)) return true;
  const item = matches(ITEM, text, at);
  if (!item) return false;
  return inItem || (!isBlank(text, at + item[0].length) && (item[1] === undefined || Number(item[1]) === 1));
}

const prefixOf = (open: Box[]): string =>
  open
    .map((box) => (box.kind === 'quote' ? '> ' : box.kind === 'note' ? '    ' : ' '.repeat(box.width)))
    .join('');

function cutOf(flow: Flow, text: string, cursor: Cursor, matched: number): Cut | null {
  const open = flow.open;
  const depth = Math.min(flow.other, open.length);
  if (depth > MOST_PATH) return null;
  const { width, first } = widthOf(cursor);
  if (isBlank(text, first)) return null;
  const settled = flow.leaf === null || (flow.leaf.kind === 'code' && width < 4);
  if (matched === open.length && depth === open.length)
    return settled ? { path: 'q'.repeat(depth), spread: false } : null;
  const box = open[depth];
  if (matched !== depth || box?.kind !== 'item' || width >= 4 || matches(BREAK, text, first)) return null;
  const item = matches(ITEM, text, first);
  if (!item || isBlank(text, first + item[0].length)) return null;
  const marker = item[0].at(-1)!;
  return marker === box.marker ? { path: `${'q'.repeat(depth)}l`, spread: flow.blank } : null;
}

function close(flow: Flow, matched: number): void {
  if (matched >= flow.open.length) return;
  flow.open.length = matched;
  if (flow.quote >= matched) flow.quote = Infinity;
  if (flow.other >= matched) flow.other = Infinity;
  flow.leaf = null;
}

function containers(flow: Flow, cursor: Cursor): boolean {
  let opened = false;
  for (;;) {
    const { width, first } = widthOf(cursor);
    if (width >= 4) return opened;
    const text = cursor.text;
    if (text[first] === '>') {
      skip(cursor, width);
      step(cursor, 1);
      if (text[cursor.at] === ' ' || text[cursor.at] === '\t') skip(cursor, 1);
      push(flow, { kind: 'quote' });
      opened = true;
      continue;
    }
    if (matches(BREAK, text, first)) return opened;
    const item = matches(ITEM, text, first);
    const paragraph = flow.leaf?.kind === 'paragraph';
    if (item) {
      const empty = isBlank(text, first + item[0].length);
      const allowed = !paragraph || (!empty && (item[1] === undefined || Number(item[1]) === 1));
      if (allowed) {
        skip(cursor, width);
        step(cursor, item[0].length);
        const after = widthOf(cursor).width;
        const spaces = empty || after >= 5 ? 1 : after;
        skip(cursor, spaces);
        push(flow, { kind: 'item', width: width + item[0].length + spaces, marker: item[0].at(-1)! });
        opened = true;
        continue;
      }
    }
    const note = paragraph ? null : matches(NOTE, text, first);
    if (note) {
      skip(cursor, width);
      step(cursor, note[0].length);
      skip(cursor, widthOf(cursor).width);
      push(flow, { kind: 'note' });
      opened = true;
      continue;
    }
    return opened;
  }
}

function leafOf(flow: Flow, cursor: Cursor): LineKind {
  const text = cursor.text;
  const { width, first } = widthOf(cursor);
  const leaf = flow.leaf;
  if (isBlank(text, first)) {
    if (leaf?.kind !== 'code') flow.leaf = null;
    return 'flow';
  }
  if (width >= 4) {
    if (leaf?.kind === 'paragraph') {
      leaf.last = text.slice(first);
      return 'flow';
    }
    if (leaf?.kind === 'table') return 'flow';
    flow.leaf = { kind: 'code' };
    return 'code';
  }
  const paragraph = leaf?.kind === 'paragraph' ? leaf : null;
  if (matches(ATX, text, first)) {
    flow.leaf = null;
    return 'flow';
  }
  const underline = paragraph !== null && matches(UNDERLINE, text, first) !== null;
  if (underline || matches(BREAK, text, first)) {
    const table = paragraph?.last.includes('|') && text[first] === '-';
    flow.leaf = underline && table ? { kind: 'table' } : null;
    return 'flow';
  }
  const fence = matches(FENCE, text, first);
  if (fence && !(fence[1]![0] === '`' && fence[2]!.includes('`'))) {
    flow.leaf = { kind: 'fence', marker: fence[1]! };
    return 'fence';
  }
  const html = htmlOf(text, first, paragraph !== null);
  if (html) {
    flow.leaf = html.kind === 'html' && endsHtml(html.end, text.slice(first + 1)) ? null : html;
    return 'html';
  }
  const rest = text.slice(first);
  if (paragraph) {
    if (isDelimiter(rest) && paragraph.last.includes('|')) flow.leaf = { kind: 'table' };
    else paragraph.last = rest;
  } else if (leaf?.kind !== 'table') flow.leaf = { kind: 'paragraph', last: rest };
  return 'flow';
}

export function read(flow: Flow, text: string): Reading {
  const cursor: Cursor = { text, at: 0, column: 0, extra: 0 };
  let matched = 0;
  if (isBlank(text, 0)) matched = Math.min(flow.quote, flow.open.length);
  else {
    let space = widthOf(cursor);
    for (; matched < flow.open.length; matched += 1) {
      const box = flow.open[matched]!;
      if (box.kind === 'quote') {
        if (space.width >= 4 || text[space.first] !== '>') break;
        skip(cursor, space.width);
        step(cursor, 1);
        if (text[cursor.at] === ' ' || text[cursor.at] === '\t') skip(cursor, 1);
        space = widthOf(cursor);
        continue;
      }
      if (space.first >= text.length) continue;
      const need = box.kind === 'note' ? 4 : box.width;
      if (space.width < need) break;
      skip(cursor, need);
      space = { width: space.width - need, first: space.first };
    }
  }
  const cut = cutOf(flow, text, cursor, matched);
  const blank = isBlank(text, cursor.at);
  const leaf = flow.leaf;
  const whole = matched === flow.open.length;
  if (whole && leaf?.kind === 'fence') {
    const { width, first } = widthOf(cursor);
    const closing = width < 4 ? matches(CLOSING, text, first) : null;
    if (closing && closing[1]![0] === leaf.marker[0] && closing[1]!.length >= leaf.marker.length)
      flow.leaf = null;
    flow.blank = blank;
    return { kind: 'fence', line: null, cut };
  }
  if (whole && leaf?.kind === 'html' && !(blank && leaf.end === null)) {
    if (endsHtml(leaf.end, text.slice(cursor.at))) flow.leaf = null;
    flow.blank = blank;
    return { kind: 'html', line: null, cut };
  }
  if (blank) {
    close(flow, matched);
    if (flow.leaf?.kind !== 'code') flow.leaf = null;
    flow.blank = true;
    return { kind: isBlank(text, 0) ? 'blank' : 'flow', line: null, cut: null };
  }
  flow.blank = false;
  if (!whole && leaf?.kind === 'paragraph') {
    const { width, first } = widthOf(cursor);
    if (!startsBlock(text, first, width, flow.open[matched]!.kind === 'item')) {
      const rest = text.slice(first);
      leaf.last = rest;
      const plain =
        flow.open.length <= MOST_PATH && !isDelimiter(rest) && matches(UNDERLINE, text, first) === null;
      return { kind: 'flow', line: plain ? prefixOf(flow.open) + rest : null, cut: null };
    }
  }
  close(flow, matched);
  containers(flow, cursor);
  return { kind: leafOf(flow, cursor), line: null, cut };
}

export const isSettled = (flow: Flow): boolean =>
  flow.leaf?.kind !== 'fence' && !(flow.leaf?.kind === 'html' && flow.leaf.end !== null);

export const isListed = (flow: Flow): boolean => flow.open.some((box) => box.kind === 'item');
