#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { listCommand, showCommand } from './components.ts';
import { initCommand } from './init.ts';
import { serve } from './mcp.ts';
import { record, summary } from './record.ts';
import { usage } from './usage.ts';

export interface Said {
  code: number;
  out: string;
  err: string;
}

export const USAGE = usage();

const version = (): string =>
  (JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string })
    .version;

function option(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
}

function recordCommand(rest: string[]): Said {
  const title = option(rest, '--title');
  const known = new Set(['--title', '--details', '--compact']);
  const unknown = rest.find((arg, i) => arg.startsWith('--') && !known.has(arg) && rest[i - 1] !== '--title');
  if (unknown) return { code: 2, out: '', err: `oriel record has no option ${unknown}.\n\n${USAGE}\n` };
  if (rest.includes('--title') && (title === undefined || title.startsWith('--'))) {
    return { code: 2, out: '', err: '--title needs words after it.\n' };
  }
  const file = rest.find((arg, i) => !arg.startsWith('--') && rest[i - 1] !== '--title');
  if (!file) return { code: 2, out: '', err: `oriel record needs a transcript file.\n\n${USAGE}\n` };
  if (!existsSync(file)) return { code: 1, out: '', err: `${file} doesn't exist.\n` };
  try {
    const done = record(file, title, rest.includes('--details'));
    const json = rest.includes('--compact')
      ? JSON.stringify(done.recording)
      : JSON.stringify(done.recording, null, 2);
    return { code: 0, out: `${json}\n`, err: summary(file, done) };
  } catch (error) {
    return { code: 1, out: '', err: `${error instanceof Error ? error.message : String(error)}\n` };
  }
}

export function main(args: string[]): Said {
  const [command, ...rest] = args;
  if (command === undefined || command === 'help' || command === '--help')
    return { code: command ? 0 : 2, out: `${USAGE}\n`, err: '' };
  if (command === '--version') return { code: 0, out: `${version()}\n`, err: '' };
  if (command === 'record') return recordCommand(rest);
  if (command === 'list') return listCommand(rest);
  if (command === 'show') return showCommand(rest);
  if (command === 'init') return initCommand(rest);
  if (command === 'mcp' && (rest.includes('--help') || rest.includes('help')))
    return { code: 0, out: `${USAGE}\n`, err: '' };
  if (command === 'mcp')
    return {
      code: 2,
      out: '',
      err:
        rest.length === 0
          ? 'oriel mcp serves MCP on stdio: an MCP client starts it.\n'
          : `oriel mcp takes nothing after it, not “${rest.join(' ')}”: an MCP client starts it as oriel mcp.\n`,
    };
  return { code: 2, out: '', err: `oriel has no command “${command}”.\n\n${USAGE}\n` };
}

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  if (process.argv[2] === 'mcp' && process.argv.length === 3) serve(version(), main);
  else {
    const said = main(process.argv.slice(2));
    process.stdout.write(said.out);
    process.stderr.write(said.err);
    process.exitCode = said.code;
  }
}
