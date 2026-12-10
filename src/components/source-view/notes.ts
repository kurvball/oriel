export interface SourceNote {
  start: number;
  end: number;
  title: string;
  text: string;
}

export interface PlacedNote {
  note: SourceNote;
  start: number;
  end: number;
  moved: boolean;
  key: number;
}

export interface Mark {
  start: number;
  end: number;
}

export function linesOf(text: string): string[] {
  return text.replace(/\r?\n$/, '').split(/\r\n|\n|\r/);
}

const lineIn = (value: number, count: number, fallback: number): number =>
  Math.min(count, Math.max(1, Number.isFinite(value) ? Math.round(value) : fallback));

const inside = (value: number, count: number): boolean =>
  Number.isFinite(value) && Math.round(value) >= 1 && Math.round(value) <= count;

export function placedNotes(notes: SourceNote[], count: number): PlacedNote[] {
  if (count < 1) return [];
  return notes.map((note, key) => {
    const first = lineIn(note.start, count, 1);
    const last = lineIn(note.end, count, first);
    const [start, end] = last < first ? [last, first] : [first, last];
    return { note, start, end, moved: !inside(note.start, count) || !inside(note.end, count), key };
  });
}

export function notedLines(placed: PlacedNote[], count: number): boolean[] {
  const steps = Array.from({ length: count + 2 }, () => 0);
  for (const each of placed) {
    steps[each.start] = steps[each.start]! + 1;
    steps[each.end + 1] = steps[each.end + 1]! - 1;
  }
  const noted = Array.from({ length: count + 1 }, () => false);
  let depth = 0;
  for (let at = 1; at <= count; at += 1) {
    depth += steps[at]!;
    noted[at] = depth > 0;
  }
  return noted;
}

export function markOf(line: number | undefined, end: number | undefined, count: number): Mark | null {
  if (line === undefined || !Number.isInteger(line) || line < 1 || line > count) return null;
  const last =
    end !== undefined && Number.isFinite(end) ? Math.min(count, Math.max(1, Math.round(end))) : line;
  return last < line ? { start: last, end: line } : { start: line, end: last };
}
