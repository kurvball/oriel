# Changelog

Every version of Oriel, newest first.

## 0.2.0

_Released 2026-12-04._

### Minor Changes

- The conversation: `Thread`, `Turn`, `StreamingText`, `Markdown` (a safe and a full profile, never raw HTML, outside images blocked), `CodeBlock` (Copy through the host, highlighting by class), `Steps` (folded, listed, or one busy line at the quiet depth), `Composer` (Send, Stop and a queue of follow-ups), `AttachmentChip`, `StateView` and `Failure`, each with a story for every state. `@kurvball/oriel/highlight` makes a Shiki highlighter for the host, with `shiki` as an optional peer. Code tokens have their own colours. The playground gains the Conversation screen.

## 0.1.0

_Released 2026-12-04._

### Minor Changes

- The ground: the run model and its JSON Schemas, a reducer that replays a recording at any moment, a Claude Code and Agent SDK reader that also reads sub-agents, questions, refused permissions and Markdown documents, a whole-text snapshot adapter, the `oriel record` command that always scrubs, six hooks and the host, design tokens with `tokens.css`, `theme.css` and `styles.css`, and the first component, `LiveLine`.
