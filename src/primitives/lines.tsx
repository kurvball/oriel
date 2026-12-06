import { diffLines } from '../core/index.ts';

export const pretty = (value: unknown): string => {
  if (value === undefined) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
};

const plain = (line: string) => line.replace(/\r$/, '');
const loosely = (line: string) => plain(line).replace(/,\s*$/, '');

export function MarkedLines({
  slot,
  text,
  against,
  only,
  json = false,
}: {
  slot: string;
  text: string;
  against?: string | null;
  only: string;
  json?: boolean;
}) {
  const lines = text.split('\n');
  const same = json ? loosely : plain;
  const alone =
    against === undefined || against === null
      ? new Set<number>()
      : new Set(
          diffLines(against.split('\n').map(same).join('\n'), lines.map(same).join('\n'))
            .filter((line) => line.kind === 'inserted' && line.text.trim() !== '')
            .map((line) => line.head! - 1),
        );
  return (
    <pre data-slot={slot}>
      <code>
        {lines.map((line, at) => (
          <span key={at} data-slot="try-line" data-only={alone.has(at) || undefined}>
            {alone.has(at) && <span data-oriel-hidden="">{only}</span>}
            {line}
            {at < lines.length - 1 ? '\n' : ''}
          </span>
        ))}
      </code>
    </pre>
  );
}
