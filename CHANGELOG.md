# Changelog

Every version of Oriel, newest first.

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
