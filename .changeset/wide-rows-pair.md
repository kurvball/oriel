---
'@kurvball/oriel': minor
---

`TextDiff` gains `layout="split"`: the base beside the head, as a file's diff in a review. Each removed line sits beside the added line it pairs with, a side stays blank where the other has a line it doesn't, long lines wrap so both sides stay in view, and unchanged lines fold as they do in one column. The new `base` and `head` words head the two columns.

```announce
rehearse: src/components/text-diff/reach.ts — TextDiff's page in the playground lists its two new stories, Split and Split not on the base.
```
