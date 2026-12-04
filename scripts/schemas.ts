import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ASK_STATES,
  ASK_WAITING,
  ATTACHMENT_KINDS,
  CALLOUT_TONES,
  CHOICE_INTENTS,
  DOC_STATES,
  FILE_CHANGES,
  QUORUMS,
  RUN_STATES,
  SECTION_STATES,
  SPEAKER_KINDS,
  STEP_KINDS,
  STEP_STATES,
  TOLD_TARGETS,
  TURN_STATES,
} from '../src/core/model.ts';

type Schema = Record<string, unknown>;

const ID = 'https://oriel.kurvball.ca/schema/v1/';
const string: Schema = { type: 'string' };
const id: Schema = { type: 'string', minLength: 1 };
const time: Schema = { type: 'string', format: 'date-time' };
const oneOf = (values: readonly string[]): Schema => ({ type: 'string', enum: [...values] });
const list = (items: Schema): Schema => ({ type: 'array', items });
const ref = (name: string, file = ''): Schema => ({ $ref: `${file}#/$defs/${name}` });
const object = (properties: Schema, required: string[]): Schema => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
const without = (values: readonly string[], left: string): string[] =>
  values.filter((value) => value !== left);

const fork = object({ reason: string, step: id, group: id }, ['reason']);
const join = object({ into: id, quorum: oneOf(QUORUMS) }, ['into', 'quorum']);
const sha256: Schema = { type: 'string', pattern: '^[0-9a-f]{64}$' };
const role = object(
  {
    id: { type: 'string', pattern: '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' },
    version: { type: 'integer', minimum: 1 },
    hash: sha256,
  },
  ['id', 'version', 'hash'],
);
const told = object({ role, rendering: sha256, target: oneOf(TOLD_TARGETS) }, [
  'role',
  'rendering',
  'target',
]);
const runFields = { id, title: string, parent: id, activity: string, fork, join, model: string, told };

const DEFS: Record<string, Schema> = {
  RunState: oneOf(RUN_STATES),
  Run: object({ ...runFields, state: ref('RunState'), started: time, ended: time }, [
    'id',
    'title',
    'state',
    'started',
  ]),
  Speaker: object({ kind: oneOf(SPEAKER_KINDS), name: string }, ['kind', 'name']),
  Attachment: object(
    { id, name: string, kind: oneOf(ATTACHMENT_KINDS), size: { type: 'number', minimum: 0 } },
    ['id', 'name', 'kind'],
  ),
  Step: object(
    {
      id,
      kind: oneOf(STEP_KINDS),
      label: string,
      state: oneOf(STEP_STATES),
      detail: string,
      started: time,
      ended: time,
      run: id,
    },
    ['id', 'kind', 'label', 'state', 'started'],
  ),
  Turn: object(
    {
      id,
      run: id,
      speaker: ref('Speaker'),
      text: string,
      activity: string,
      state: oneOf(TURN_STATES),
      steps: list(ref('Step')),
      attachments: list(ref('Attachment')),
      started: time,
      ended: time,
    },
    ['id', 'run', 'speaker', 'text', 'state', 'steps', 'attachments', 'started'],
  ),
  Choice: object({ id, label: string, intent: oneOf(CHOICE_INTENTS) }, ['id', 'label']),
  Answer: object({ choice: id, text: string, by: string, at: time }, ['by', 'at']),
  Ask: object(
    {
      id,
      run: id,
      step: id,
      from: string,
      says: string,
      choices: list(ref('Choice')),
      other: { type: 'boolean' },
      risk: string,
      command: string,
      waiting: oneOf(ASK_WAITING),
      state: oneOf(ASK_STATES),
      asked: time,
      answer: ref('Answer'),
    },
    ['id', 'run', 'from', 'says', 'choices', 'waiting', 'state', 'asked'],
  ),
  FileEntry: object({ path: string, change: oneOf(FILE_CHANGES) }, ['path', 'change']),
  Block: {
    oneOf: [
      object({ kind: { const: 'text' }, text: string }, ['kind', 'text']),
      object({ kind: { const: 'callout' }, tone: oneOf(CALLOUT_TONES), text: string, title: string }, [
        'kind',
        'tone',
        'text',
      ]),
      object({ kind: { const: 'quote' }, text: string, source: string, run: id }, ['kind', 'text']),
      object({ kind: { const: 'figure' }, alt: string, src: string, caption: string }, ['kind', 'alt']),
      object({ kind: { const: 'files' }, files: list(ref('FileEntry')) }, ['kind', 'files']),
      object({ kind: { const: 'code' }, code: string, language: string }, ['kind', 'code']),
    ],
  },
  Section: object(
    { id, heading: string, state: oneOf(SECTION_STATES), blocks: list(ref('Block')), before: string },
    ['id', 'heading', 'blocks'],
  ),
  Doc: object(
    { id, run: id, title: string, kind: string, state: oneOf(DOC_STATES), sections: list(ref('Section')) },
    ['id', 'title', 'sections'],
  ),
};

export function viewModelSchema(): Schema {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `${ID}view-model.schema.json`,
    title: 'Oriel view model',
    description: "The plain data Oriel's components draw: runs, their turns and steps, asks and documents.",
    ...object(
      { runs: list(ref('Run')), turns: list(ref('Turn')), asks: list(ref('Ask')), docs: list(ref('Doc')) },
      ['runs', 'turns', 'asks', 'docs'],
    ),
    $defs: DEFS,
  };
}

const VM = 'view-model.schema.json';

function event(type: string, fields: Schema, required: string[]): Schema {
  return object({ type: { const: type }, at: time, ...fields }, ['type', 'at', ...required]);
}

export function recordingSchema(): Schema {
  const runStart = object({ ...runFields, state: ref('RunState', VM) }, ['id', 'title']);
  const turnStart = object(
    { id, run: id, speaker: ref('Speaker', VM), attachments: list(ref('Attachment', VM)) },
    ['id', 'run', 'speaker'],
  );
  const stepStart = object({ id, kind: oneOf(STEP_KINDS), label: string, run: id }, ['id', 'kind', 'label']);
  const askOpen = object(
    {
      id,
      run: id,
      step: id,
      from: string,
      says: string,
      choices: list(ref('Choice', VM)),
      other: { type: 'boolean' },
      risk: string,
      command: string,
      waiting: oneOf(ASK_WAITING),
    },
    ['id', 'run', 'from', 'says', 'choices', 'waiting'],
  );
  const nullable = { type: ['string', 'null'] };
  const events = [
    event('run.started', { run: runStart }, ['run']),
    event('run.state', { run: id, state: ref('RunState', VM) }, ['run', 'state']),
    event('run.activity', { run: id, activity: nullable }, ['run', 'activity']),
    event('turn.started', { turn: turnStart }, ['turn']),
    event('turn.text', { turn: id, text: string, mode: oneOf(['append', 'replace']) }, [
      'turn',
      'text',
      'mode',
    ]),
    event('turn.activity', { turn: id, activity: nullable }, ['turn', 'activity']),
    event('turn.ended', { turn: id, state: oneOf(without(TURN_STATES, 'streaming')) }, ['turn', 'state']),
    event('step.started', { turn: id, step: stepStart }, ['turn', 'step']),
    event('step.ended', { step: id, state: oneOf(without(STEP_STATES, 'running')), detail: string }, [
      'step',
      'state',
    ]),
    event('ask.opened', { ask: askOpen }, ['ask']),
    event(
      'ask.closed',
      {
        ask: id,
        state: oneOf(without(ASK_STATES, 'open')),
        answer: object({ choice: id, text: string, by: string }, ['by']),
      },
      ['ask', 'state'],
    ),
    event('doc.set', { doc: ref('Doc', VM) }, ['doc']),
  ];
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `${ID}recording.schema.json`,
    title: 'Oriel recording',
    description: 'A run recorded as events in time order. Replaying them gives the view model at any moment.',
    ...object({ version: { const: 1 }, title: string, events: list(ref('RunEvent')) }, ['version', 'events']),
    $defs: { RunEvent: { oneOf: events } },
  };
}

export const schemaText = (schema: Schema): string => `${JSON.stringify(schema, null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = fileURLToPath(new URL('../schema/v1/', import.meta.url));
  writeFileSync(`${folder}view-model.schema.json`, schemaText(viewModelSchema()));
  writeFileSync(`${folder}recording.schema.json`, schemaText(recordingSchema()));
  process.stdout.write('Wrote schema/v1/view-model.schema.json and schema/v1/recording.schema.json.\n');
}
