export const MOST_LINES = 200;
export const CUT_WINDOW = 50;
export const MOST_MARKERS = 32;
export const MOST_INDENT = 128;
export const MOST_RUNS = 1000;
export const MOST_CELLS = 20_000;

const TAB = 4;
const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const MARKER = /(?:>|[-*+](?=[ \t]|$)|\d{1,9}[.)](?=[ \t]|$))/y;
const BREAK = /^ {0,3}([*_-])(?:[ \t]*\1){2,}[ \t]*$/;
const RUNS = /\*+|_+|~+/g;
const TICKS = /`+/g;
const CLOSERS = /\]/g;

export function opensFence(line: string): string | null {
  return FENCE.exec(line)?.[1] ?? null;
}

export function closesFence(line: string, fence: string): boolean {
  const match = FENCE.exec(line);
  return (
    match !== null && match[1]![0] === fence[0] && match[1]!.length >= fence.length && match[2]!.trim() === ''
  );
}

interface Prefix {
  kept: string;
  end: number;
  capped: boolean;
}

function prefixOf(line: string): Prefix {
  let at = 0;
  let columns = 0;
  let markers = 0;
  let kept = '';
  let capped = false;
  while (at < line.length) {
    while (at < line.length && (line[at] === ' ' || line[at] === '\t')) {
      columns += line[at] === '\t' ? TAB - (columns % TAB) : 1;
      if (markers <= MOST_MARKERS && columns <= MOST_INDENT) kept += line[at];
      else capped = true;
      at += 1;
    }
    MARKER.lastIndex = at;
    const marker = MARKER.exec(line);
    if (!marker) break;
    markers += 1;
    columns += marker[0].length;
    at += marker[0].length;
    if (markers <= MOST_MARKERS) kept += marker[0];
    else capped = true;
  }
  return { kept, end: at, capped };
}

function escapedRuns(rest: string, counts: { runs: number; ticks: number; closers: number }): string {
  let out = '';
  let at = 0;
  while (at < rest.length) {
    const char = rest[at]!;
    if (char === '\\') {
      out += rest.slice(at, at + 2);
      at += 2;
      continue;
    }
    if (char === '*' || char === '_' || char === '~' || char === '`') {
      let end = at + 1;
      while (end < rest.length && rest[end] === char) end += 1;
      const over = char === '`' ? ++counts.ticks > MOST_RUNS : ++counts.runs > MOST_RUNS;
      out += over ? `\\${char}`.repeat(end - at) : rest.slice(at, end);
      at = end;
      continue;
    }
    if (char === ']') out += ++counts.closers > MOST_RUNS ? '\\]' : ']';
    else out += char;
    at += 1;
  }
  return out;
}

const countOf = (text: string, pattern: RegExp): number => text.match(pattern)?.length ?? 0;

export function bounded(markdown: string): string {
  const busy =
    countOf(markdown, RUNS) > MOST_RUNS ||
    countOf(markdown, TICKS) > MOST_RUNS ||
    countOf(markdown, CLOSERS) > MOST_RUNS;
  const counts = { runs: 0, ticks: 0, closers: 0 };
  let fence: string | null = null;
  let changed = false;
  const lines = markdown.split('\n').map((line) => {
    if (fence !== null) {
      if (closesFence(line, fence)) fence = null;
      return line;
    }
    fence = opensFence(line);
    if (fence !== null) return line;
    const prefix = prefixOf(line);
    const rest = line.slice(prefix.end);
    const kept = busy && !BREAK.test(line) ? escapedRuns(rest, counts) : rest;
    if (!prefix.capped && kept === rest) return line;
    changed = true;
    return prefix.kept + kept;
  });
  return changed ? lines.join('\n') : markdown;
}
