---
name: oriel
description: Build the screens of an AI product with Oriel (@kurvball/oriel), the React library that draws agent work. Use it when a task adds or changes a screen that shows a conversation, agents at work, an ask a person answers, a run's status, or a document an agent wrote, in a project that depends on @kurvball/oriel.
---

# Build with Oriel

Oriel draws what agents do and what they need from a person. It runs nothing: no model, no network, no storage. Your
app holds the data and the actions; Oriel draws them and calls back.

## Set it up once

In an app that has `@kurvball/oriel` installed but doesn't import it yet, run `npx --no-install oriel init --dry-run
--json` at the app's root, read what it would change, then run it without `--dry-run`. It imports Oriel's stylesheet
into the app's CSS, writes `oriel-theme.css` for the app's own colours, and writes a first component, `FirstThread`.
It only adds lines; follow its `next` steps.

## Look a component up first

Before you write a component of your own, find Oriel's. Each step goes through the `oriel` MCP server when the client
has it (`npx --no-install oriel mcp`), or through the command with `--json` when it doesn't. Both answer with the same
JSON.

1. **Find the component for the moment.** The `list` tool (`group` to narrow it), or `oriel list --json`: each
   component's name, what it draws, where it imports from, its states and its playground page.
2. **Read it before you use it.** The `show` tool with `name`, or `oriel show <Component> --json`: an example, every
   prop with its type, default and whether it's required, every word with its default, its `data-slot` names and state
   attributes, and its states. Pass only the props it lists; change text through `words`, never by forking.
3. **See it.** Each component has a reference page (`docs`) with its example and every prop. Working in Oriel's own
   repository, each state also has a playground page (`page`, such as `#/c/thread/streaming`) once `pnpm playground`
   runs.
4. **Feed it a run.** The `record` tool with `transcript`, or `oriel record <transcript.jsonl> --compact`, turns a
   Claude Code session into a scrubbed recording; `replay(recording)` folds it into the run model the components draw.

Only when nothing fits, write your own, from Oriel's tokens and slots, and say why in the pull request.

## Start from the run model

Every component draws the run model: runs, turns, steps, asks and documents. Build it before you draw anything.

- From events, as the app receives them: `reduce(model, event)`, starting from `emptyModel()`.
- From a recording, at any moment: `replay(recording, until)`. `combine` merges recordings; `span` gives the first and
  last time.
- From a Claude Code or Agent SDK transcript: `fromClaudeCode(lines)`, or `claudeCodeReader()` to read one as it grows.
- From whole-text snapshots a server streams: `fromSnapshots(frames, { turn, run })`.

Import these from `@kurvball/oriel/core`. Components take the model's records or plain props, never events.

## Pick the component for the moment

| The moment                              | Components                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| A conversation                          | `Thread`, `Turn`, `StreamingText`, `Markdown`, `CodeBlock`                      |
| An agent at work                        | `LiveLine`, `Steps` (`depth="quiet"` for one busy line)                         |
| The person's next message               | `Composer`, `AttachmentChip`                                                    |
| An agent waits on a person              | `Ask`, `AskRow`, `AskList`, `Decided`                                           |
| Where work stands                       | `StatusWord`, `Elapsed`, `PhaseTrack`, `RunRow`                                 |
| Several agents                          | `RunRoster`, `RunTree`                                                          |
| A document an agent wrote, and changes  | `Document`, `DocSection`, `Callout`, `Quote`, `Figure`, `FileList`, `ProseDiff` |
| Pages written about code, and its files | `PageList`, `PageView`, `NodeMap`, `FileTree`, `SourceView`, `FilePath`         |
| Nothing yet, or an error                | `StateView`, `Failure`                                                          |
| A question about selected words         | `SelectionAsk`, from `@kurvball/oriel/selection-ask`                            |

Check a component's props with `show` before you use it, or in its reference page:
https://oriel.kurvball.ca/reference/components/

## Rules

- **Words are props.** Every visible word has a plain English default in the component's `words`. Change them with the
  `words` prop, or for the whole app with `<WordsProvider words={{ Composer: { placeholder: '…' } }}>`. Never fork a
  component to change its text.
- **The host does what only the app can.** `<HostProvider host={{ openLink, openFile, copy, portal, Button }}>` gives
  components links, files, the clipboard, a popup container and the app's own button. Without `openLink`, a link is a
  plain link that opens in a new tab; give the host `openLink` to route links through the app.
- **Style by slot.** Import `@kurvball/oriel/styles.css` for Oriel's look, or leave it out and select `data-slot` and
  `data-*` state attributes in your own CSS. Never select by class or by DOM shape: slots are the public API.
- **Untrusted text stays safe.** `Markdown` with `profile="safe"` (the default) draws no links and no images. `full`
  sends links through the host and loads only images the host allows. Raw HTML is always text.
- **Time is a prop.** Components that show elapsed time take `now`. Pass it in stories and tests, so nothing depends on
  the clock.
- **Unavailable stays focusable.** Oriel's buttons never use `disabled`: they set `aria-disabled` and say why in words.
  Do the same with your own.

## Recordings and privacy

`oriel record <transcript.jsonl>` turns a Claude Code transcript into a recording, and always scrubs home folders,
emails and secrets. A real transcript may still hold private data: never commit one, or a recording made from one.
Tests use synthetic transcripts.

## Check your work

- A story for each state the screen can be in, with its data in `args` and a fixed `now`.
- Each component's states in light and dark, and with `data-contrast="more"`, `data-density="compact"` and
  `data-text-scale="large"` on the root.

The whole site is text for an agent at https://oriel.kurvball.ca/llms.txt.
