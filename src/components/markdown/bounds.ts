import { flowOf, read } from './flow.ts';

export const MOST_LINES = 200;
export const MOST_MARKERS = 32;
export const MOST_INDENT = 128;
export const MOST_CELLS = 20_000;

const TAB = 4;
const MARKER = /(?:>|[-*+](?=[ \t]|$)|\d{1,9}[.)](?=[ \t]|$))/y;

function cappedOf(line: string): string | null {
  let at = 0;
  let columns = 0;
  let markers = 0;
  let kept = '';
  let capped = false;
  for (;;) {
    const start = at;
    let space = '';
    let dropped = false;
    let width = columns;
    while (line[at] === ' ' || line[at] === '\t') {
      width += line[at] === '\t' ? TAB - (width % TAB) : 1;
      if (markers < MOST_MARKERS && width <= MOST_INDENT) space += line[at];
      else dropped = true;
      at += 1;
    }
    MARKER.lastIndex = at;
    const marker = MARKER.exec(line);
    if (!marker) {
      at = start;
      break;
    }
    columns = width + marker[0].length;
    markers += 1;
    at += marker[0].length;
    if (markers <= MOST_MARKERS) kept += space + marker[0];
    capped ||= dropped || markers > MOST_MARKERS;
  }
  return capped ? kept + line.slice(at) : null;
}

export function bounded(markdown: string): string {
  const flow = flowOf();
  const lines = markdown.split('\n');
  let changed = false;
  for (let at = 0; at < lines.length; at += 1) {
    if (read(flow, lines[at]!).kind !== 'flow') continue;
    const capped = cappedOf(lines[at]!);
    if (capped === null) continue;
    lines[at] = capped;
    changed = true;
  }
  return changed ? lines.join('\n') : markdown;
}
