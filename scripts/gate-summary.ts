import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface Answer {
  ok?: boolean;
  summary?: string;
  details?: string;
  links?: { label?: string; url?: string; kind?: string }[];
}

export function gateSummary(text: string): string {
  let answer: Answer;
  try {
    answer = JSON.parse(text) as Answer;
  } catch {
    return '### Rehearse couldn’t answer\n\nThe comparison printed no gate answer; its log says why.\n';
  }
  const links = (answer.links ?? [])
    .filter((link) => link.url)
    .map((link) => `- [${link.label ?? link.url}](${link.url})`);
  return [
    `### Rehearse: ${answer.ok ? 'ok' : 'not ok'}`,
    '',
    answer.summary ?? '',
    ...(answer.details ? ['', answer.details] : []),
    ...(links.length > 0 ? ['', ...links] : []),
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ?? 'rehearse-answer.json';
  process.stdout.write(gateSummary(existsSync(file) ? readFileSync(file, 'utf8') : ''));
}
