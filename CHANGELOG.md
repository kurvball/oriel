# Changelog

Every version of Oriel, newest first.

## 1.5.1

_Released 2026-12-04._

### Patch Changes

- `oriel init` changes nothing when a file it would write or edit leads outside the app's folder through a symbolic link, a dangling one included: it says which, and stops before writing anything.

## 1.5.0

_Released 2026-12-04._

### Minor Changes

- `oriel init` sets Oriel up in a React 19 app: it imports Oriel's stylesheet into the app's CSS (with its Tailwind theme in a Tailwind 4 app, and the CSS a shadcn `components.json` names), writes `oriel-theme.css` with Oriel's colours and fonts to change, light and dark (under `.dark` in a shadcn app), and writes a first component, `FirstThread`, with the recording it replays. It only adds lines, never replaces a file, and takes `--dry-run` and `--json` (schema/v1/init.schema.json).

## 1.4.0

_Released 2026-12-04._

### Minor Changes

- Four components that compare a base with a head: `Comparison` shows two screenshots side by side, with a slider or as an overlay, `ChangedAreas` draws the areas that changed over an image, `Differences` lists what differs that isn't a picture, and `TextDiff` compares two texts line by line. Core adds `diffLines`.

## 1.3.0

_Released 2026-12-04._

### Minor Changes

- Look a component up before you build: `oriel list` and `oriel show <Component>` give Oriel's components with what each draws, an example, every prop and word with its default, its slots, state attributes and states, and its playground and reference pages, as text or with `--json` (schema/v1/list.schema.json and show.schema.json). `oriel mcp` serves list, show and record as MCP tools by the family's MCP contract, and the oriel skill now teaches agents to look a component up first.

## 1.2.0

_Released 2026-12-04._

### Minor Changes

- Oriel carries Acta 1.0.0, whose record is now stable: from here it only grows by optional fields and event types. `claudeCodeReader` and `fromClaudeCode` take `told`, the role the run's agent was given, a response's usage is written once, not once per content block, and a session's later `init` updates the run's folder; the run model is the same.

## 1.1.0

_Released 2026-12-04._

### Minor Changes

- Oriel's core now comes from Acta 0.4.0, the family's record of an agent's run, which Oriel carries inside its own package; npm and pnpm install it with no access to Acta's repository. `@kurvball/oriel/core` keeps every 1.0 name, and a recording 1.0 wrote still replays. What you may notice:

  - Every reader scrubs what it returns by default: `fromClaudeCode`, `claudeCodeReader` and `fromSnapshots`, which, while scrubbing, holds back a word still being written until a later frame finishes it. `{ scrub: false }` gives 1.0's output. `oriel record` scrubbed already; its counts now include the run's folder.
  - Recordings carry Acta's new optional fields: their source, the run's folder, tool calls with their slots, usage per model call, reasons, ask kinds, todo lists and checkpoints. Validate them with Acta's schemas: Oriel's `schema/v1/` stays as 1.0 left it and doesn't take the new fields.
  - In TypeScript, `RunEvent` has five more types (`turn.usage`, `todo.set`, `checkpoint`, `checkpoint.restored`, `context.compacted`), so an exhaustive `switch` over it needs their cases; `step.started` and `ask.opened` name their kind as a word, which the reducer reads into the closed `StepKind` and `AskKind`; a `ClaudeCodeReader` has a `source`; and `ViewModel` is a type alias of Acta's `RunModel`.
  - `@kurvball/oriel/core` also exports `canonical`, `canonicalText` and `CANONICAL_VERSION`, and the new model types and lists.

## 1.0.0

_Released 2026-12-04._

### Major Changes

- 1.0: the API is stable. Documents and runs join it: `Document` (sections that say what changed, Copy as Markdown), `DocSection`, `Callout`, `Quote`, `Figure`, `FileList`, `RunRoster` (agents at a glance) and `RunTree` (runs and their sub-agents as a tree with lanes, moved through with the arrow keys), and `runTree` and `markdownFromDoc` in the core. A run can say what it was told, without the text: its optional `told` names a role by id, version and hash, the hash of its rendering, and the engine it was rendered for, an optional field in the v1 schemas. The package ships an agent skill at `skill/oriel/SKILL.md`. The playground gains the Side pane screen. One name from 0.3 changes: a snapshot frame's `stage` is now `activity`. The [upgrade guide](https://oriel.kurvball.ca/upgrade/v1/) says what to change from 0.2 and from 0.3.

## 0.3.0

_Released 2026-12-04._

### Minor Changes

- Decisions and status: `Ask` (the pick first, a risk line, the exact command, an answer in words), `AskRow`, `AskList` (open asks across runs, grouped by what waiting costs), `Decided` (with Change), `StatusWord`, `Elapsed`, `PhaseTrack` (with a held phase at a gate), `RunRow`, `ProseDiff` (word by word, paragraphs paired first) and `SelectionAsk` (from `@kurvball/oriel/selection-ask`, with `@base-ui/react` as an optional peer). `diffWords` and `diffParagraphs` join the core. The playground gains the Inbox screen.

  `ask.opened` for an ask that is already closed opens it again, so a recording can change a decision. Oriel sets no inline style any more: text only for screen readers carries `data-oriel-hidden`, which Oriel's stylesheet hides; an app that leaves the stylesheet out hides it with its own rule, as the slots reference shows.

## 0.2.0

_Released 2026-12-04._

### Minor Changes

- The conversation: `Thread`, `Turn`, `StreamingText`, `Markdown` (a safe and a full profile, never raw HTML, outside images blocked), `CodeBlock` (Copy through the host, highlighting by class), `Steps` (folded, listed, or one busy line at the quiet depth), `Composer` (Send, Stop and a queue of follow-ups), `AttachmentChip`, `StateView` and `Failure`, each with a story for every state. `@kurvball/oriel/highlight` makes a Shiki highlighter for the host, with `shiki` as an optional peer. Code tokens have their own colours. The playground gains the Conversation screen.

## 0.1.0

_Released 2026-12-04._

### Minor Changes

- The ground: the run model and its JSON Schemas, a reducer that replays a recording at any moment, a Claude Code and Agent SDK reader that also reads sub-agents, questions, refused permissions and Markdown documents, a whole-text snapshot adapter, the `oriel record` command that always scrubs, six hooks and the host, design tokens with `tokens.css`, `theme.css` and `styles.css`, and the first component, `LiveLine`.
