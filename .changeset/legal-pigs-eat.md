---
'@kurvball/oriel': minor
---

Markdown draws a link with a title and no target, `[words](# "context")`, as a term with its context in a tip, and shows a linked title in the same tip. `drawLink`, on `Markdown` or on the host for every Markdown in the app, draws a link the app's own way, such as a `work:` link as a button that opens that work (`DrawLink`, `MarkdownLink`). `Host` gains `drawLink`, so code that builds a whole `Host` by hand adds it as `null`.

```announce
rehearse: src/components/markdown/reach.ts — Markdown's page in the playground lists its two new stories, Terms and Link hook.
```
