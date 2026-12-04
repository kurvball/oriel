import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { errorsOf, validActaRecord, validRecording } from '../../test/schema.ts';
import type {
  Answer,
  Ask,
  AskState,
  AskWaiting,
  Attachment,
  AttachmentKind,
  Block,
  CalloutTone,
  Choice,
  ChoiceIntent,
  ClaudeCodeOptions,
  ClaudeCodeReader,
  DiffPart,
  Doc,
  DocState,
  FileChange,
  FileEntry,
  Quorum,
  Recording,
  Run,
  RunEvent,
  RunEventType,
  RunState,
  RunTreeLayout,
  Scrubbed,
  Section,
  SectionState,
  SnapshotFrame,
  SnapshotOptions,
  Speaker,
  SpeakerKind,
  Step,
  StepKind,
  StepState,
  Told,
  TreeEdge,
  TreeNode,
  Turn,
  TurnState,
  ViewModel,
} from './index.ts';
import * as core from './index.ts';

const VALUES_IN_1_0 = [
  'RUN_STATES',
  'QUORUMS',
  'SPEAKER_KINDS',
  'TURN_STATES',
  'STEP_KINDS',
  'STEP_STATES',
  'ASK_WAITING',
  'ASK_STATES',
  'ATTACHMENT_KINDS',
  'SECTION_STATES',
  'DOC_STATES',
  'CHOICE_INTENTS',
  'CALLOUT_TONES',
  'FILE_CHANGES',
  'RUN_EVENT_TYPES',
  'emptyModel',
  'isSettled',
  'combine',
  'reduce',
  'replay',
  'span',
  'claudeCodeReader',
  'fromClaudeCode',
  'docFromMarkdown',
  'markdownFromDoc',
  'fromSnapshots',
  'elapsedMs',
  'formatElapsed',
  'formatSize',
  'noneScrubbed',
  'scrubJson',
  'scrubText',
  'diffParagraphs',
  'diffWords',
  'runTree',
];

type NamedIn1_0 = [
  Answer,
  Ask,
  AskState,
  AskWaiting,
  Attachment,
  AttachmentKind,
  Block,
  CalloutTone,
  Choice,
  ChoiceIntent,
  ClaudeCodeOptions,
  ClaudeCodeReader,
  DiffPart,
  Doc,
  DocState,
  FileChange,
  FileEntry,
  Quorum,
  Recording,
  Run,
  RunEvent,
  RunEventType,
  RunState,
  RunTreeLayout,
  Scrubbed,
  Section,
  SectionState,
  SnapshotFrame,
  SnapshotOptions,
  Speaker,
  SpeakerKind,
  Step,
  StepKind,
  StepState,
  Told,
  TreeEdge,
  TreeNode,
  Turn,
  TurnState,
  ViewModel,
];

const RECORDINGS = new URL('../../playground/recordings/', import.meta.url);

describe('the core Oriel takes from Acta', () => {
  it('still exports every name 1.0 exported', () => {
    expect(VALUES_IN_1_0.filter((name) => !(name in core))).toEqual([]);
    expectTypeOf<NamedIn1_0>().not.toBeNever();
  });

  it('replays a recording 1.0 wrote, with no source, which 1.0’s schema still takes', () => {
    const at = '2026-01-15T12:00:00Z';
    const old: Recording = {
      version: 1,
      title: 'Fix the total',
      events: [
        { type: 'run.started', at, run: { id: 'r', title: 'Fix the total' } },
        { type: 'turn.started', at, turn: { id: 't', run: 'r', speaker: { kind: 'agent', name: 'Claude' } } },
        { type: 'turn.text', at, turn: 't', text: 'Found it.', mode: 'replace' },
        { type: 'step.started', at, turn: 't', step: { id: 's', kind: 'read', label: 'Read total.ts' } },
        { type: 'step.ended', at, step: 's', state: 'ok' },
      ],
    };
    expect(validRecording(old), errorsOf(validRecording)).toBe(true);
    const model = core.replay(old);
    expect(model.turns[0]).toMatchObject({ text: 'Found it.', steps: [{ kind: 'read', state: 'ok' }] });
  });

  it('writes recordings Acta’s schema takes', () => {
    for (const name of readdirSync(RECORDINGS).filter((file) => file.endsWith('.json'))) {
      const recording = JSON.parse(readFileSync(new URL(name, RECORDINGS), 'utf8')) as unknown;
      expect(validActaRecord(recording), `${name}: ${errorsOf(validActaRecord)}`).toBe(true);
    }
  });

  it('turns snapshots into text as 1.0 did with scrub: false, and holds back an unfinished word by default', () => {
    const frames: SnapshotFrame[] = [
      { at: '2026-01-15T12:00:00Z', text: '' },
      { at: '2026-01-15T12:00:04Z', text: 'Three ideas' },
      { at: '2026-01-15T12:00:09Z', text: 'Two ideas', state: 'done' },
    ];
    const texts = (scrub?: boolean) =>
      core
        .fromSnapshots(frames, { turn: 't', run: 'r', ...(scrub === false && { scrub }) })
        .flatMap((event) => (event.type === 'turn.text' ? [event.text] : []));
    expect(texts(false)).toEqual(['Three ideas', 'Two ideas']);
    expect(texts()).toEqual(['Three ', 'Two ideas']);
  });
});
