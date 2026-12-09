---
'@kurvball/oriel': minor
---

`AttentionMark` and `WorkLink` take a `kind`, `'fix'` or `'spike'`, for rows of work other than a whole run: a quick fix draws a bar and a spike a wedge in place of the dot, in the attention's colour, filled while it needs you or is at work and outlined otherwise. A kind is said before the attention, as in "A quick fix. At work", through the new words `kinds` and `spoken`, and `WorkLink`'s name says it too. The type `WorkKind` names them. Without a kind, both draw as before. New stories: `AttentionMark`'s QuickFix, QuickFixNeedsYou, SpikeAtWork and SpikeNew, and `WorkLink`'s QuickFix and Spike.
