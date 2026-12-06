---
'@kurvball/oriel': minor
---

`CallView`, `FileView` and `PieceView`, for what a try shows on each side, and `TryFailures`, for what failed in it. `CallView` shows an API call's request and answer (`CallAnswer`), `FileView` what a job wrote (`FileOutput`), as rows, lines, JSON or a folder, and `PieceView` a component's live view and, for each color scheme, its accessibility tree, problems, errors and screenshot (`PieceScheme`). Given the other side as `against`, each marks what that side lacks: a changed status or cell with what it was, a row, and each line. `TryFailures` lists each failure (`TryFailure`) with its line or step and what was expected, or why the try didn't run (`TryBroke`).

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains CallView, FileView, PieceView and TryFailures.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains CallView, FileView, PieceView and TryFailures.
```
