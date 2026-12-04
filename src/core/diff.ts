export type DiffPart = { kind: 'same' | 'inserted' | 'deleted'; text: string };

const LIMIT = 2_000_000;
const PARAGRAPH_LIMIT = 250_000;
const ALIKE = 0.4;

const tokensOf = (text: string): string[] => text.match(/\s+|[^\s]+/g) ?? [];
const blank = (text: string): boolean => /^\s+$/.test(text);

function merged(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  for (const part of parts) {
    const last = out.at(-1);
    if (last && last.kind === part.kind) last.text += part.text;
    else if (part.text !== '') out.push({ ...part });
  }
  return out;
}

function joined(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  let at = 0;
  while (at < parts.length) {
    const part = parts[at]!;
    if (part.kind === 'same') {
      out.push(part);
      at += 1;
      continue;
    }
    let deleted = '';
    let inserted = '';
    while (at < parts.length) {
      const each = parts[at]!;
      const next = parts[at + 1];
      if (each.kind === 'deleted') deleted += each.text;
      else if (each.kind === 'inserted') inserted += each.text;
      else if (blank(each.text) && next && next.kind !== 'same') {
        deleted += each.text;
        inserted += each.text;
      } else break;
      at += 1;
    }
    if (deleted !== '') out.push({ kind: 'deleted', text: deleted });
    if (inserted !== '') out.push({ kind: 'inserted', text: inserted });
  }
  return out;
}

function trimmed<T>(a: T[], b: T[], equal: (x: T, y: T) => boolean) {
  let start = 0;
  while (start < a.length && start < b.length && equal(a[start]!, b[start]!)) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && equal(a[endA - 1]!, b[endB - 1]!)) {
    endA -= 1;
    endB -= 1;
  }
  return { start, endA, endB };
}

function lcs(rows: number, columns: number, match: (i: number, j: number) => boolean): Uint32Array[] {
  const table = Array.from({ length: rows + 1 }, () => new Uint32Array(columns + 1));
  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = columns - 1; j >= 0; j -= 1) {
      table[i]![j] = match(i, j) ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  return table;
}

export function diffWords(before: string, after: string): DiffPart[] {
  const a = tokensOf(before);
  const b = tokensOf(after);
  const { start, endA, endB } = trimmed(a, b, (x, y) => x === y);
  const head: DiffPart = { kind: 'same', text: a.slice(0, start).join('') };
  const tail: DiffPart = { kind: 'same', text: a.slice(endA).join('') };
  const x = a.slice(start, endA);
  const y = b.slice(start, endB);
  if (x.length * y.length > LIMIT) {
    return merged([
      head,
      { kind: 'deleted', text: x.join('') },
      { kind: 'inserted', text: y.join('') },
      tail,
    ]);
  }
  const table = lcs(x.length, y.length, (i, j) => x[i] === y[j]);
  const middle: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      middle.push({ kind: 'same', text: x[i]! });
      i += 1;
      j += 1;
    } else if (i < x.length && (j === y.length || table[i + 1]![j]! >= table[i]![j + 1]!)) {
      middle.push({ kind: 'deleted', text: x[i]! });
      i += 1;
    } else {
      middle.push({ kind: 'inserted', text: y[j]! });
      j += 1;
    }
  }
  return joined(merged([head, ...middle, tail]));
}

const wordsOf = (text: string): Set<string> => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

function alike(a: Set<string>, b: Set<string>): boolean {
  if (a.size === 0 || b.size === 0) return false;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return (2 * shared) / (a.size + b.size) >= ALIKE;
}

const paragraphsOf = (text: string): string[] =>
  text
    .replaceAll(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '');

export function diffParagraphs(before: string, after: string): DiffPart[][] {
  const a = paragraphsOf(before);
  const b = paragraphsOf(after);
  const { start, endA, endB } = trimmed(a, b, (x, y) => x === y);
  const same = (text: string): DiffPart[] => [{ kind: 'same', text }];
  const head = a.slice(0, start).map(same);
  const tail = a.slice(endA).map(same);
  const x = a.slice(start, endA);
  const y = b.slice(start, endB);
  if (x.length * y.length > PARAGRAPH_LIMIT) {
    return [
      ...head,
      ...x.map((text): DiffPart[] => [{ kind: 'deleted', text }]),
      ...y.map((text): DiffPart[] => [{ kind: 'inserted', text }]),
      ...tail,
    ];
  }
  const wordsX = x.map(wordsOf);
  const wordsY = y.map(wordsOf);
  const one = x.length === 1 && y.length === 1;
  const pairs = (i: number, j: number) => one || x[i] === y[j] || alike(wordsX[i]!, wordsY[j]!);
  const table = lcs(x.length, y.length, pairs);
  const middle: DiffPart[][] = [];
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && pairs(i, j) && table[i]![j] === table[i + 1]![j + 1]! + 1) {
      middle.push(x[i] === y[j] ? same(x[i]!) : diffWords(x[i]!, y[j]!));
      i += 1;
      j += 1;
    } else if (i < x.length && (j === y.length || table[i + 1]![j]! >= table[i]![j + 1]!)) {
      middle.push([{ kind: 'deleted', text: x[i]! }]);
      i += 1;
    } else {
      middle.push([{ kind: 'inserted', text: y[j]! }]);
      j += 1;
    }
  }
  return [...head, ...middle, ...tail];
}

export interface DiffLine {
  kind: 'same' | 'inserted' | 'deleted';
  text: string;
  base?: number;
  head?: number;
  parts?: DiffPart[];
}

const linesOf = (text: string): string[] => {
  const lines = text.replaceAll(/\r\n?/g, '\n').split('\n');
  if (lines.at(-1) === '') lines.pop();
  return lines;
};

function paired(deleted: DiffLine[], inserted: DiffLine[]): DiffLine[] {
  const count = Math.min(deleted.length, inserted.length);
  for (let at = 0; at < count; at += 1) {
    const before = deleted[at]!;
    const after = inserted[at]!;
    if (!alike(wordsOf(before.text), wordsOf(after.text))) continue;
    const parts = diffWords(before.text, after.text);
    before.parts = parts.filter((part) => part.kind !== 'inserted');
    after.parts = parts.filter((part) => part.kind !== 'deleted');
  }
  return [...deleted, ...inserted];
}

export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before);
  const b = linesOf(after);
  const { start, endA, endB } = trimmed(a, b, (x, y) => x === y);
  const out: DiffLine[] = a
    .slice(0, start)
    .map((text, at) => ({ kind: 'same', text, base: at + 1, head: at + 1 }));
  const x = a.slice(start, endA);
  const y = b.slice(start, endB);
  const table = x.length * y.length > LIMIT ? null : lcs(x.length, y.length, (i, j) => x[i] === y[j]);
  let deleted: DiffLine[] = [];
  let inserted: DiffLine[] = [];
  const flush = () => {
    out.push(...paired(deleted, inserted));
    deleted = [];
    inserted = [];
  };
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (table && i < x.length && j < y.length && x[i] === y[j]) {
      flush();
      out.push({ kind: 'same', text: x[i]!, base: start + i + 1, head: start + j + 1 });
      i += 1;
      j += 1;
    } else if (i < x.length && (j === y.length || !table || table[i + 1]![j]! >= table[i]![j + 1]!)) {
      deleted.push({ kind: 'deleted', text: x[i]!, base: start + i + 1 });
      i += 1;
    } else {
      inserted.push({ kind: 'inserted', text: y[j]!, head: start + j + 1 });
      j += 1;
    }
  }
  flush();
  const shift = endB - endA;
  out.push(
    ...a.slice(endA).map((text, at): DiffLine => ({
      kind: 'same',
      text,
      base: endA + at + 1,
      head: endA + shift + at + 1,
    })),
  );
  return out;
}
