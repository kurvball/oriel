---
'@kurvball/oriel': minor
---

`TryList` and `TryAnswer`, for trying a change before it merges. `TryList` numbers the tries to pick from, each named by its verdict (`TryVerdict`: same, said, unsaid, new or fails) and what the person said of it last (`TryItem`). `TryAnswer` asks whether a try works, with a note: Save stays out of reach until the person says, and `onAnswer` returns or resolves to why the app refused it (`TryAnswerGiven`, `TryRefusal`). Earlier tries (`TryRecord`) say what was said, on which side, the note, when and by whom, in the shape of Rehearse's tries.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains TryList and TryAnswer.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains TryList and TryAnswer.
```
