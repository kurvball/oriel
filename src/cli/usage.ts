import { groupsText } from './components.ts';

export interface Option {
  flag: string;
  value?: string;
  says: string;
}

export interface Command {
  name: string;
  args: string;
  says: string;
  options: Option[];
}

export const COMMANDS: Command[] = [
  {
    name: 'record',
    args: '<transcript.jsonl>',
    says: "Reads a Claude Code transcript, and its sub-agents' transcripts beside it, and prints a recording: the run model as events, as JSON. Home paths, email addresses and secrets are always scrubbed.",
    options: [
      { flag: '--title', value: '<words>', says: "The recording's title, and the run's." },
      {
        flag: '--details',
        says: 'Keeps the first 40 lines of each tool result in its step. Without it, results are left out.',
      },
      { flag: '--compact', says: 'Prints the JSON on one line.' },
    ],
  },
  {
    name: 'list',
    args: '',
    says: "Lists Oriel's components by group, each with what it draws. Look here first for a component that fits a screen.",
    options: [
      {
        flag: '--group',
        value: '<group>',
        says: `Only one group: ${groupsText()}.`,
      },
      { flag: '--json', says: 'Prints the list as JSON, as schema/v1/list.schema.json describes.' },
    ],
  },
  {
    name: 'show',
    args: '<Component>',
    says: 'Shows one component: what it draws, an example, every prop and word with its default, its slots and state attributes, its states, and where its playground page and reference are.',
    options: [{ flag: '--json', says: 'Prints it as JSON, as schema/v1/show.schema.json describes.' }],
  },
  {
    name: 'init',
    args: '',
    says: "Sets Oriel up in a React 19 app, run at its root: imports Oriel's stylesheet into the app's CSS (and its Tailwind theme with Tailwind 4), writes oriel-theme.css with Oriel's colours, shadows and fonts to change, and writes a first component, FirstThread, with the recording it replays. It only adds lines, never replaces a file, and changes nothing that leads outside the app's folder, through a symbolic link or otherwise.",
    options: [
      { flag: '--dir', value: '<path>', says: "The app's root, if not the current folder." },
      {
        flag: '--css',
        value: '<file>',
        says: "The CSS file to import Oriel into, if not the one it finds (shadcn's, or the one that imports Tailwind).",
      },
      {
        flag: '--components',
        value: '<folder>',
        says: 'Where to write FirstThread, if not components/oriel.',
      },
      { flag: '--dry-run', says: 'Says what it would change, and changes nothing.' },
      { flag: '--force', says: 'Writes oriel-theme.css and the first component again, over the ones there.' },
      { flag: '--json', says: 'Prints what it changed as JSON, as schema/v1/init.schema.json describes.' },
    ],
  },
  {
    name: 'mcp',
    args: '',
    says: "Serves list, show and record as MCP tools on stdio, for an agent's client to start. Each answers with the JSON its command prints, and the oriel skill teaches the loop.",
    options: [],
  },
  { name: 'help', args: '', says: 'Prints how to use the command.', options: [] },
  { name: '--version', args: '', says: "Prints Oriel's version.", options: [] },
];

export const EXIT_CODES: { code: number; says: string }[] = [
  { code: 0, says: 'The command did what it was asked.' },
  {
    code: 1,
    says: "It couldn't do it: the transcript doesn't exist or holds no JSON lines, no component has that name, or init can't set Oriel up in that app (no package.json, no React 19, or a path outside the app).",
  },
  { code: 2, says: 'The command or an option is wrong.' },
];

export function usage(): string {
  const lines = ['Usage: oriel <command>', '', 'Commands:'];
  for (const command of COMMANDS) {
    const options = command.options.map(
      (option) => `[${option.flag}${option.value ? ` ${option.value}` : ''}]`,
    );
    lines.push(`  ${[command.name, command.args, ...options].filter(Boolean).join(' ')}`);
    lines.push(`      ${command.says}`);
    for (const option of command.options) lines.push(`      ${option.flag}  ${option.says}`);
  }
  return lines.join('\n');
}
