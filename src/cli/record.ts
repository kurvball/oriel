import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fromClaudeCode, noneScrubbed, scrubJson, type Recording, type Scrubbed } from '../core/index.ts';
import { plural } from '../core/format.ts';

export interface Read {
  lines: unknown[];
  skipped: number;
}

export function readLines(text: string): Read {
  const lines: unknown[] = [];
  let skipped = 0;
  for (const raw of text.split('\n')) {
    if (raw.trim() === '') continue;
    try {
      lines.push(JSON.parse(raw));
    } catch {
      skipped += 1;
    }
  }
  return { lines, skipped };
}

const idOf = (file: string, lines: unknown[]): string => {
  const first = lines[0];
  if (first && typeof first === 'object' && 'agentId' in first && typeof first.agentId === 'string')
    return first.agentId;
  return basename(file, '.jsonl').replace(/^agent-/, '');
};

export function subagentsBeside(transcript: string): Record<string, unknown[]> {
  const folder = join(dirname(transcript), basename(transcript, '.jsonl'), 'subagents');
  if (!existsSync(folder)) return {};
  const found: Record<string, unknown[]> = {};
  for (const name of readdirSync(folder)
    .filter((file) => file.endsWith('.jsonl'))
    .sort()) {
    const { lines } = readLines(readFileSync(join(folder, name), 'utf8'));
    found[idOf(name, lines)] = lines;
  }
  return found;
}

export interface Recorded {
  recording: Recording;
  scrubbed: Scrubbed;
  skipped: number;
  subagents: number;
}

export function record(transcript: string, title?: string, details = false): Recorded {
  const { lines, skipped } = readLines(readFileSync(transcript, 'utf8'));
  if (lines.length === 0)
    throw new Error(`${transcript} holds no JSON lines: it isn't a Claude Code transcript.`);
  const subagents = subagentsBeside(transcript);
  const recording = fromClaudeCode(lines, { subagents, details, scrub: false, ...(title && { title }) });
  const scrubbed = noneScrubbed();
  return {
    recording: scrubJson(recording, scrubbed),
    scrubbed,
    skipped,
    subagents: Object.keys(subagents).length,
  };
}

export function summary(file: string, done: Recorded): string {
  const turns = done.recording.events.filter((event) => event.type === 'turn.started').length;
  const steps = done.recording.events.filter((event) => event.type === 'step.started').length;
  const runs = done.recording.events.filter((event) => event.type === 'run.started').length - 1;
  const { paths, emails, secrets } = done.scrubbed;
  const lines = [
    `Recorded ${plural(turns, 'turn', 'turns')}, ${plural(steps, 'step', 'steps')} and ${plural(Math.max(0, runs), 'sub-agent', 'sub-agents')} from ${basename(file)}.`,
    `Scrubbed ${plural(paths, 'home path', 'home paths')}, ${plural(emails, 'email address', 'email addresses')} and ${plural(secrets, 'secret', 'secrets')}.`,
  ];
  if (done.skipped > 0) lines.push(`Skipped ${plural(done.skipped, 'line', 'lines')} that weren't JSON.`);
  return `${lines.join('\n')}\n`;
}
