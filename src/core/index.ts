import type { RunModel, RunRecord, Source } from '@kurvball/acta';

export { ATTENTION_ORDER, mostAttention, type Attention } from './attention.ts';

export {
  ASK_KINDS,
  ASK_STATES,
  ASK_WAITING,
  ATTACHMENT_KINDS,
  CALLOUT_TONES,
  CANONICAL_VERSION,
  canonical,
  canonicalText,
  CHOICE_INTENTS,
  combine,
  DOC_STATES,
  emptyModel,
  FILE_CHANGES,
  isSettled,
  noneScrubbed,
  QUORUMS,
  reduce,
  replay,
  RUN_EVENT_TYPES,
  RUN_STATES,
  scrubJson,
  scrubText,
  SECTION_STATES,
  span,
  SPEAKER_KINDS,
  STEP_KINDS,
  STEP_STATES,
  TODO_STATES,
  TURN_STATES,
} from '@kurvball/acta';
export type {
  Answer,
  Ask,
  AskKind,
  AskState,
  AskWaiting,
  Attachment,
  AttachmentKind,
  Block,
  CalloutTone,
  Call,
  Canonical,
  Checkpoint,
  Choice,
  ChoiceIntent,
  Compaction,
  Doc,
  DocState,
  FileChange,
  FileEntry,
  Quorum,
  Readable,
  Run,
  RunEvent,
  RunEventType,
  RunModel,
  RunRecord,
  RunState,
  Said,
  Scrubbed,
  Section,
  SectionState,
  Slot,
  Source,
  Speaker,
  SpeakerKind,
  Step,
  StepFile,
  StepKind,
  StepState,
  Todo,
  TodoState,
  Told,
  ToolCall,
  Turn,
  TurnState,
  Usage,
} from '@kurvball/acta';
export {
  claudeCodeReader,
  fromClaudeCode,
  type ClaudeCodeOptions,
  type ClaudeCodeReader,
} from '@kurvball/acta/claude-code';
export { docFromMarkdown, markdownFromDoc } from '@kurvball/acta/markdown';
export { fromSnapshots, type SnapshotFrame, type SnapshotOptions } from '@kurvball/acta/snapshots';
export { elapsedMs, formatElapsed, formatSize } from './format.ts';
export { diffLines, diffParagraphs, diffWords, type DiffLine, type DiffPart } from './diff.ts';
export { runTree, type RunTreeLayout, type TreeEdge, type TreeNode } from './run-tree.ts';

export type ViewModel = RunModel;

export interface Recording extends Omit<RunRecord, 'source'> {
  source?: Source;
}
