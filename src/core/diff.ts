export type DiffPart = { kind: 'same' | 'inserted' | 'deleted'; text: string };

const LIMIT = 2_000_000;

const tokensOf = (text: string): string[] => text.match(/\s+|[^\s]+/g) ?? [];

function merged(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  for (const part of parts) {
    const last = out.at(-1);
    if (last && last.kind === part.kind) last.text += part.text;
    else if (part.text !== '') out.push({ ...part });
  }
  return out;
}

export function diffWords(before: string, after: string): DiffPart[] {
  const a = tokensOf(before);
  const b = tokensOf(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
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
  const table = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i -= 1) {
    for (let j = y.length - 1; j >= 0; j -= 1) {
      table[i]![j] =
        x[i] === y[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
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
  return merged([head, ...middle, tail]);
}

const same = (table: Uint32Array[], i: number, j: number): boolean => table[i + 1]?.[j + 1] === table[i]?.[j];

export function diffParagraphs(before: string, after: string): DiffPart[][] {
  const split = (text: string) => text.split(/\n{2,}/).filter((paragraph) => paragraph.trim() !== '');
  const a = split(before);
  const b = split(after);
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i]![j] =
        a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  const out: DiffPart[][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push([{ kind: 'same', text: a[i]! }]);
      i += 1;
      j += 1;
    } else if (i < a.length && j < b.length && same(table, i, j)) {
      out.push(diffWords(a[i]!, b[j]!));
      i += 1;
      j += 1;
    } else if (i < a.length && (j === b.length || table[i + 1]![j]! >= table[i]![j + 1]!)) {
      out.push([{ kind: 'deleted', text: a[i]! }]);
      i += 1;
    } else {
      out.push([{ kind: 'inserted', text: b[j]! }]);
      j += 1;
    }
  }
  return out;
}
