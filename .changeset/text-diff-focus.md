---
'@kurvball/oriel': minor
---

`TextDiff`'s lines are a region that takes keyboard focus, named by the new word `lines`, with a focus ring, so a person who can't use a mouse can scroll a diff wider than its box (`text-diff-lines`). `ChangedFiles` names each file's lines by its path, through its word `lines`, so several open diffs keep distinct names. Every `TextDiff` story in the lines layout gains that region in its accessibility tree, and draws as before until its lines are focused.

```announce
rehearse: src/components/text-diff/TextDiff.stories.tsx#Changed — TextDiff's lines are a region named Lines that takes keyboard focus, so a diff wider than its box scrolls from the keyboard.
rehearse: src/components/text-diff/TextDiff.stories.tsx#AllContext — TextDiff's lines are a region named Lines that takes keyboard focus, so a diff wider than its box scrolls from the keyboard.
rehearse: src/components/text-diff/TextDiff.stories.tsx#Same — TextDiff's lines are a region named Lines that takes keyboard focus, so a diff wider than its box scrolls from the keyboard.
rehearse: src/components/text-diff/TextDiff.stories.tsx#NotOnTheBase — TextDiff's lines are a region named Lines that takes keyboard focus, so a diff wider than its box scrolls from the keyboard.
rehearse: src/components/text-diff/TextDiff.stories.tsx#NotOnTheHead — TextDiff's lines are a region named Lines that takes keyboard focus, so a diff wider than its box scrolls from the keyboard.
```
