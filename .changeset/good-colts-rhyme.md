---
'@kurvball/oriel': minor
---

Oriel's core now comes from Acta 0.4.0, the family's record of an agent's run, which Oriel carries inside its own package; npm and pnpm install it with no access to Acta's repository. `@kurvball/oriel/core` keeps every 1.0 name, and a recording 1.0 wrote still replays. What you may notice:

- Every reader scrubs what it returns by default: `fromClaudeCode`, `claudeCodeReader` and `fromSnapshots`, which, while scrubbing, holds back a word still being written until a later frame finishes it. `{ scrub: false }` gives 1.0's output. `oriel record` scrubbed already; its counts now include the run's folder.
- Recordings carry Acta's new optional fields: their source, the run's folder, tool calls with their slots, usage per model call, reasons, ask kinds, todo lists and checkpoints. Validate them with Acta's schemas: Oriel's `schema/v1/` stays as 1.0 left it and doesn't take the new fields.
- In TypeScript, `RunEvent` has five more types (`turn.usage`, `todo.set`, `checkpoint`, `checkpoint.restored`, `context.compacted`), so an exhaustive `switch` over it needs their cases; `step.started` and `ask.opened` name their kind as a word, which the reducer reads into the closed `StepKind` and `AskKind`; a `ClaudeCodeReader` has a `source`; and `ViewModel` is a type alias of Acta's `RunModel`.
- `@kurvball/oriel/core` also exports `canonical`, `canonicalText` and `CANONICAL_VERSION`, and the new model types and lists.
