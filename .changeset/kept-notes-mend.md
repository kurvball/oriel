---
'@kurvball/oriel': minor
---

`MemoryList`: what the agent keeps, as notes of what the person decided, why, and what each phase taught (`MemoryNote`, `MemoryKind`), each with where it came from. Correct opens a note in a field in its place and gives focus back when it closes (`onCorrect`); Forget leaves the note in place, struck through, with an Undo that gets focus (`onForget`, `onRestore`, `MemoryState`). `editing` and `onEditingChange` let the app keep which field is open.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains MemoryList.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains MemoryList.
```
