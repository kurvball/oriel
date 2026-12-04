# Changelog

Every version of Oriel, newest first.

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
