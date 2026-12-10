---
'@kurvball/oriel': minor
---

A new component, `ChangedFiles`, lists the files a change touched as a reviewer reads them: each file's path, whether it was added, changed, removed or renamed, the path a rename came from, why it changed and where it lives. Each row opens onto the file's `TextDiff`, by line or side by side with `layout`, drawn only once it's open; a file that isn't text, or is too long to show, says so instead. `open` and `onOpenChange` let the app keep which files are open, by each file's `id`, or its path, with `#2` and on for a path seen before. Its stories are Closed, OpenOnItsLines, SeveralOpen, SideBySide, Renamed, Removed, NotText, TooLarge and NoFiles.
