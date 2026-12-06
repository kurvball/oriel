import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDS, EXIT_CODES } from '../../src/cli/index.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CONTENT = join(ROOT, 'docs/src/content/docs');

interface Since {
  cli: Record<string, string>;
  json: Record<string, string>;
  tokens: Record<string, string>;
}

export const SINCE = JSON.parse(readFileSync(join(ROOT, 'docs/since.json'), 'utf8')) as Since;

function since(part: 'cli' | 'json', entry: string): string {
  const version = SINCE[part][entry];
  if (!version)
    throw new Error(
      `docs/since.json has no ${part} entry for “${entry}”: add it, as "unreleased" if it is new.`,
    );
  return version;
}

function write(path: string, text: string): void {
  const file = join(CONTENT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

const escape = (text: string): string =>
  text
    .split(/(`[^`]*`)/)
    .map((part) =>
      part.startsWith('`') ? part : part.replace(/[{}]/g, (brace) => `\\${brace}`).replace(/</g, '&lt;'),
    )
    .join('');

function page(
  path: string,
  meta: { title: string; description: string; type: string; source: string },
  body: string[],
): void {
  const up = '../'.repeat(path.split('/').length + 1);
  write(
    path,
    [
      '---',
      `title: ${meta.title}`,
      `description: ${JSON.stringify(meta.description)}`,
      `type: ${meta.type}`,
      'editUrl: false',
      '---',
      '',
      `import DontEditWarning from '${up}components/DontEditWarning.astro';`,
      `import Since from '${up}components/Since.astro';`,
      '',
      `<DontEditWarning source="${meta.source}" />`,
      '',
      ...body,
      '',
    ].join('\n'),
  );
}

export function cliPage(): string[] {
  const lines = [
    'Run `oriel` through your package manager, from the folder that holds the transcript: `pnpm exec oriel`, or',
    '`npx --no-install oriel`.',
    '',
    '| Exit code | Means |',
    '| --- | --- |',
    ...EXIT_CODES.map((exit) => `| ${exit.code} | ${escape(exit.says)} |`),
    '',
  ];
  for (const command of COMMANDS) {
    const name = `oriel ${command.name}`;
    lines.push(`## ${name}`, '', `<Since v="${since('cli', command.name)}" />`, '');
    lines.push(
      'The command takes this form.',
      '',
      '```sh title="Terminal"',
      [name, command.args].filter(Boolean).join(' '),
      '```',
      '',
    );
    lines.push(escape(command.says), '');
    if (command.options.length > 0) {
      lines.push('| Option | Added in | What it does |', '| --- | --- | --- |');
      for (const option of command.options) {
        const flag = `\`${option.flag}${option.value ? ` ${option.value}` : ''}\``;
        lines.push(
          `| ${flag} | <Since v="${since('cli', `${command.name} ${option.flag}`)}" /> | ${escape(option.says)} |`,
        );
      }
      lines.push('');
    }
  }
  return lines;
}

interface Schema {
  type?: string | string[];
  const?: unknown;
  enum?: unknown[];
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  oneOf?: Schema[];
  $ref?: string;
  $defs?: Record<string, Schema>;
  description?: string;
  title?: string;
}

function typeOf(schema: Schema): string {
  if (schema.const !== undefined) return `\`${JSON.stringify(schema.const)}\``;
  if (schema.enum) return schema.enum.map((value) => `\`${JSON.stringify(value)}\``).join(', ');
  if (schema.$ref) {
    const name = schema.$ref.split('/').at(-1)!;
    return name === 'RunEvent' ? '[events](#events)' : `[${name}](#${name.toLowerCase()})`;
  }
  if (schema.type === 'array') return `list of ${schema.items ? typeOf(schema.items) : 'values'}`;
  if (schema.oneOf) return schema.oneOf.map(typeOf).join(' or ');
  if (Array.isArray(schema.type)) return schema.type.join(' or ');
  if (schema.properties) return 'object';
  return schema.type ?? 'value';
}

const fieldSince = (key: string, inherited: string): string => SINCE.json[`field ${key}`] ?? inherited;

function rows(schema: Schema, added: string, prefix = ''): string[] {
  return Object.entries(schema.properties ?? {}).flatMap(([key, value]) => {
    const path = `${prefix}${key}`;
    const needed = schema.required?.includes(key) ?? false;
    const own = fieldSince(key, added);
    const row = `| \`${path}\` | ${typeOf(value)} | ${needed ? 'yes' : 'no'} | <Since v="${own}" /> |`;
    return value.properties ? [row, ...rows(value, own, `${path}.`)] : [row];
  });
}

function table(schema: Schema, added: string): string[] {
  return ['| Field | Type | Required | Added in |', '| --- | --- | --- | --- |', ...rows(schema, added), ''];
}

const readSchema = (name: string): Schema =>
  JSON.parse(readFileSync(join(ROOT, 'schema/v1', name), 'utf8')) as Schema;

export function jsonPage(): string[] {
  const model = readSchema('view-model.schema.json');
  const recording = readSchema('recording.schema.json');
  const lines = [
    'Oriel publishes JSON Schemas, draft 2020-12. Each is served at its `$id`, so a validator can fetch it by name.',
    '',
    "The recording and view-model schemas are Oriel 1.0's, frozen. From 1.1 the record is Acta's, and Acta's schemas describe it, open within version 1:",
    "they sit in the Acta package inside Oriel's (`node_modules/@kurvball/acta/schema/v1/`). A recording these schemas",
    "take still reads and replays, but one 1.1 writes carries fields they don't take, so validate it with Acta's.",
    '',
    '| Schema | `$id` |',
    '| --- | --- |',
    '| Recording | [`/schema/v1/recording.schema.json`](/schema/v1/recording.schema.json) |',
    '| View model | [`/schema/v1/view-model.schema.json`](/schema/v1/view-model.schema.json) |',
    '| `oriel list --json` | [`/schema/v1/list.schema.json`](/schema/v1/list.schema.json) |',
    '| `oriel show --json` | [`/schema/v1/show.schema.json`](/schema/v1/show.schema.json) |',
    '| `oriel init --json` | [`/schema/v1/init.schema.json`](/schema/v1/init.schema.json) |',
    '',
    'The `list` and `show` answers describe the components, as the [CLI](/reference/cli/) and its MCP server give them,',
    'and the `init` answer says what it changed in an app. They are open: a minor release may add an optional field, such as a new detail about a component, and never removes',
    'or renames one, so a reader ignores the fields it doesn’t know.',
    '',
    'Before 1.0.0 a shape may change in a minor release, and the changelog says so. From 1.0.0, version 1 is frozen: a',
    'changed shape is a major release and a `schema/v2/`.',
    '',
    '## Recording',
    '',
    `<Since v="${since('json', 'recording')}" />`,
    '',
    escape(recording.description ?? ''),
    '',
    ...table(recording, since('json', 'recording')),
    '### Events',
    '',
    'Every event has a `type` and an `at` time. The reducer ignores an event for an id it doesn’t know.',
    '',
  ];
  for (const event of recording.$defs?.RunEvent?.oneOf ?? []) {
    const type = event.properties?.type?.const as string;
    const fields = {
      ...event,
      properties: Object.fromEntries(
        Object.entries(event.properties ?? {}).filter(([key]) => key !== 'type'),
      ),
    };
    lines.push(`#### \`${type}\``, '', ...table(fields, since('json', 'recording')));
  }
  lines.push(
    '## View model',
    '',
    `<Since v="${since('json', 'view-model')}" />`,
    '',
    escape(model.description ?? ''),
    '',
  );
  lines.push(...table(model, since('json', 'view-model')));
  for (const [name, def] of Object.entries(model.$defs ?? {})) {
    lines.push(`### ${name}`, '');
    if (def.oneOf) {
      lines.push(`One of these shapes, told apart by \`kind\`.`, '');
      for (const shape of def.oneOf)
        lines.push(
          `#### \`${JSON.stringify(shape.properties?.kind?.const)}\``,
          '',
          ...table(shape, since('json', 'view-model')),
        );
    } else if (def.properties) lines.push(...table(def, since('json', 'view-model')));
    else lines.push(`${typeOf(def)}.`, '');
  }
  return lines;
}

type Group = { [key: string]: unknown };

const leaves = (group: Group, path: string[] = []): string[][] =>
  '$value' in group
    ? [path]
    : Object.entries(group)
        .filter(([key]) => !key.startsWith('$'))
        .flatMap(([key, child]) => leaves(child as Group, [...path, key]));

const cssName = (path: string[]): string =>
  path[0] === 'color' && path[1] === 'base'
    ? `--${path.slice(2).join('-')}`
    : path[0] === 'color'
      ? `--oriel-${path.slice(2).join('-')}`
      : path[0] === 'shadcn'
        ? `--${path.slice(1).join('-')}`
        : `--oriel-${path.join('-')}`;

export function tokensPage(): string[] {
  const read = (name: string) =>
    JSON.parse(readFileSync(join(ROOT, 'src/tokens', `${name}.tokens.json`), 'utf8')) as Group;
  const names = [...leaves(read('light')), ...leaves(read('base'))].map(cssName);
  return [
    'Every custom property `tokens.css` defines. The base colours and `--radius` take shadcn’s names, so an app’s own',
    'theme wins and shadcn’s components take Oriel’s look; the rest start with `--oriel-`. The theme attributes on the',
    'root switch their values.',
    '',
    '| Attribute | Values | Switches |',
    '| --- | --- | --- |',
    "| `data-theme` | `light`, `dark` | Every colour. Without it, the operating system's scheme decides. |",
    '| `data-contrast` | `more` | Muted text, borders and inputs, to the text colour |',
    '| `data-density` | `compact` | The space scale |',
    '| `data-text-scale` | `large`, `dense` | The text scale: larger, or denser for a desktop app |',
    '| `data-motion` | `reduced` | Every loop stands still and every transition takes no time, as under the reduced-motion setting |',
    '',
    '| Custom property | Added in |',
    '| --- | --- |',
    ...names.map((name) => `| \`${name}\` | <Since v="${SINCE.tokens[name] ?? SINCE.tokens['*']}" /> |`),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  page(
    'reference/cli.mdx',
    {
      title: 'CLI',
      description:
        'The oriel command: record a Claude Code transcript as a recording, with every option and exit code.',
      type: 'reference',
      source: 'src/cli/usage.ts',
    },
    cliPage(),
  );
  page(
    'reference/json.mdx',
    {
      title: 'JSON contract',
      description:
        'The recording and view-model schemas, every event and every field, with the version each arrived in.',
      type: 'reference',
      source: 'schema/v1/',
    },
    jsonPage(),
  );
  page(
    'reference/tokens.mdx',
    {
      title: 'Tokens',
      description: 'Every custom property tokens.css defines, and the theme attributes that switch them.',
      type: 'reference',
      source: 'src/tokens/',
    },
    tokensPage(),
  );
  const changelog = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8').replace(/^# Changelog\n+/, '');
  write(
    'changelog.md',
    [
      '---',
      'title: Changelog',
      'description: Every version of Oriel, newest first.',
      'type: changelog',
      'editUrl: false',
      '---',
      '',
      changelog,
    ].join('\n'),
  );
  mkdirSync(join(ROOT, 'docs/public/schema/v1'), { recursive: true });
  for (const name of [
    'recording.schema.json',
    'view-model.schema.json',
    'list.schema.json',
    'show.schema.json',
    'init.schema.json',
  ]) {
    copyFileSync(join(ROOT, 'schema/v1', name), join(ROOT, 'docs/public/schema/v1', name));
  }
  process.stdout.write('Wrote the CLI, JSON contract, tokens and changelog pages, and served the schemas.\n');
}
