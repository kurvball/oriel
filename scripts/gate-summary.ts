import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface Answer {
  ok?: boolean;
  summary?: string;
  details?: string;
  links?: { title?: string; url?: string; kind?: string }[];
  annotations?: { file?: string; line?: number; level?: string; title?: string; message?: string }[];
  tool?: { name?: string; version?: string };
}

const MOST = 50;

function answerOf(text: string): Answer | null {
  try {
    const answer = JSON.parse(text) as unknown;
    return answer && typeof answer === 'object' ? (answer as Answer) : null;
  } catch {
    return null;
  }
}

export function gateSummary(text: string, code?: number): string {
  const answer = answerOf(text);
  if (!answer || (code !== undefined && code > 1))
    return [
      '### Rehearse couldn’t answer',
      '',
      answer?.summary ?? 'The comparison printed no gate answer; its log says why.',
      ...(answer?.details ? ['', answer.details] : []),
      '',
    ].join('\n');
  const tool = answer.tool?.name
    ? ` (${[answer.tool.name, answer.tool.version].filter(Boolean).join(' ')})`
    : '';
  const links = (answer.links ?? [])
    .filter((link) => link.url)
    .map((link) => `- [${link.title ?? link.url}](${link.url})`);
  return [
    `### Rehearse: ${answer.ok ? 'ok' : 'not ok'}${tool}`,
    '',
    answer.summary ?? '',
    ...(answer.details ? ['', answer.details] : []),
    ...(links.length > 0 ? ['', ...links] : []),
    '',
  ].join('\n');
}

const escaped = (value: string): string =>
  value.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
const property = (value: string): string => escaped(value).replaceAll(':', '%3A').replaceAll(',', '%2C');

export function gateAnnotations(text: string): string {
  const answer = answerOf(text);
  return (answer?.annotations ?? [])
    .filter((note) => note.file && note.message)
    .slice(0, MOST)
    .map((note) => {
      const level = note.level === 'warning' || note.level === 'notice' ? note.level : 'error';
      const where = [
        `file=${property(note.file!)}`,
        ...(note.line ? [`line=${note.line}`] : []),
        ...(note.title ? [`title=${property(note.title)}`] : []),
      ].join(',');
      return `::${level} ${where}::${escaped(note.message!)}\n`;
    })
    .join('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , file = 'rehearse-answer.json', code, mode] = process.argv;
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  process.stdout.write(
    mode === '--annotations' ? gateAnnotations(text) : gateSummary(text, code ? Number(code) : undefined),
  );
}
