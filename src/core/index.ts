import type { RunModel, RunRecord, Source } from '@kurvball/acta';

export * from '@kurvball/acta';
export {
  claudeCodeReader,
  fromClaudeCode,
  type ClaudeCodeOptions,
  type ClaudeCodeReader,
} from '@kurvball/acta/claude-code';
export { docFromMarkdown, markdownFromDoc } from '@kurvball/acta/markdown';
export { fromSnapshots, type SnapshotFrame, type SnapshotOptions } from '@kurvball/acta/snapshots';
export { elapsedMs, formatElapsed, formatSize } from './format.ts';
export { diffParagraphs, diffWords, type DiffPart } from './diff.ts';
export { runTree, type RunTreeLayout, type TreeEdge, type TreeNode } from './run-tree.ts';

export type ViewModel = RunModel;
export type Recording = Omit<RunRecord, 'source'> & { source?: Source };
