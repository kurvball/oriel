---
'@kurvball/oriel': minor
---

Oriel's core now comes from Acta 0.4.0, the family's record of an agent's run, which Oriel carries inside its own package. Two things you may notice: `fromClaudeCode` and `oriel record` scrub by default (`{ scrub: false }` gives 1.0's output), and recordings carry Acta's new optional fields: their source, the run's folder, tool calls with their slots, usage per model call, reasons, ask kinds, todo lists and checkpoints. `@kurvball/oriel/core` also exports Acta's `canonical`, and a recording 1.0 wrote still replays. Oriel's `schema/v1/` stays as 1.0 left it; Acta's schemas describe the record from now on.
