---
'@kurvball/oriel': minor
---

Decisions and status: `Ask` (the pick first, a risk line, the exact command, an answer in words), `AskRow`, `AskList` (open asks across runs, grouped by what waiting costs), `Decided` (with Change), `StatusWord`, `Elapsed`, `PhaseTrack` (with a held phase at a gate), `RunRow`, `ProseDiff` (word by word, paragraphs paired first) and `SelectionAsk` (from `@kurvball/oriel/selection-ask`, with `@base-ui/react` as an optional peer). `diffWords` and `diffParagraphs` join the core. The playground gains the Inbox screen.

`ask.opened` for an ask that is already closed opens it again, so a recording can change a decision. Oriel sets no inline style any more: text only for screen readers carries `data-oriel-hidden`, which Oriel's stylesheet hides; an app that leaves the stylesheet out hides it with its own rule, as the slots reference shows.
