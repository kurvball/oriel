import listed from './components.json' with { type: 'json' };
import type { Said } from './oriel.ts';

export interface Prop {
  name: string;
  type: string;
  default: string | null;
  required: boolean;
  since: string;
  does: string;
}

export interface Component {
  name: string;
  group: string;
  summary: string;
  description: string;
  import: string;
  since: string;
  example: string;
  props: Prop[];
  words: { name: string; default: string }[];
  slots: string[];
  attributes: string[];
  states: { name: string; page: string }[];
  page: string;
  docs: string;
}

export const COMPONENTS = listed as Component[];

export const GROUPS = [...new Set(COMPONENTS.map((each) => each.group))];

export const groupsText = (): string => `${GROUPS.slice(0, -1).join(', ')} or ${GROUPS.at(-1)}`;

const find = (name: string): Component | undefined =>
  COMPONENTS.find((each) => each.name.toLowerCase() === name.toLowerCase());

export function listCommand(rest: string[]): Said {
  const unknown = rest.find((arg) => arg.startsWith('--') && arg !== '--json' && arg !== '--group');
  if (unknown) return { code: 2, out: '', err: `oriel list has no option ${unknown}.\n` };
  const at = rest.indexOf('--group');
  const group = at === -1 ? undefined : rest[at + 1];
  if (at !== -1 && (!group || group.startsWith('--')))
    return { code: 2, out: '', err: '--group needs a group after it.\n' };
  const stray = rest.find((arg, index) => !arg.startsWith('--') && (at === -1 || index !== at + 1));
  if (stray) return { code: 2, out: '', err: `oriel list takes only options, not “${stray}”.\n` };
  if (group && !GROUPS.some((each) => each.toLowerCase() === group.toLowerCase()))
    return { code: 1, out: '', err: `Oriel has no group called ${group}; the groups are ${groupsText()}.\n` };
  const chosen = COMPONENTS.filter((each) => !group || each.group.toLowerCase() === group.toLowerCase());
  if (rest.includes('--json')) {
    const components = chosen.map(
      ({ name, group: of, summary, import: from, since, states, page, docs }) => ({
        name,
        group: of,
        summary,
        import: from,
        since,
        states: states.map((state) => state.name),
        page,
        docs,
      }),
    );
    return { code: 0, out: `${JSON.stringify({ v: 1, components })}\n`, err: '' };
  }
  const groups = [...new Set(chosen.map((each) => each.group))];
  const lines = groups.flatMap((name) => [
    name,
    ...chosen.filter((each) => each.group === name).map((each) => `  ${each.name}: ${each.summary}`),
    '',
  ]);
  return { code: 0, out: `${lines.join('\n')}`, err: '' };
}

export function showCommand(rest: string[]): Said {
  const unknown = rest.find((arg) => arg.startsWith('--') && arg !== '--json');
  if (unknown) return { code: 2, out: '', err: `oriel show has no option ${unknown}.\n` };
  const name = rest.find((arg) => !arg.startsWith('--'));
  if (!name) return { code: 2, out: '', err: 'oriel show needs a component, such as Thread.\n' };
  const component = find(name);
  if (!component)
    return { code: 1, out: '', err: `Oriel has no component called ${name}; oriel list names them.\n` };
  if (rest.includes('--json'))
    return { code: 0, out: `${JSON.stringify({ v: 1, ...component })}\n`, err: '' };
  const lines = [
    `${component.name}, from ${component.import} (since ${component.since})`,
    '',
    component.description,
    '',
    component.example,
    '',
    'Props:',
    ...component.props.map(
      (prop) =>
        `  ${prop.name}${prop.required ? '' : '?'}: ${prop.type}${prop.default ? ` = ${prop.default}` : ''}. ${prop.does}`,
    ),
    ...(component.words.length > 0
      ? ['', 'Words:', ...component.words.map((word) => `  ${word.name}: ${word.default}`)]
      : []),
    '',
    `Slots: ${component.slots.join(', ')}`,
    ...(component.attributes.length > 0 ? [`State attributes: ${component.attributes.join(', ')}`] : []),
    `States: ${component.states.map((state) => state.name).join(', ')}`,
    `Playground: ${component.page}`,
    `Docs: ${component.docs}`,
    '',
  ];
  return { code: 0, out: lines.join('\n'), err: '' };
}
