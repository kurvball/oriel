---
'@kurvball/oriel': minor
---

Six components draw pages written about code, a map of how its parts connect, and its files, read only. They run nothing: the app reads the files, loads the pages, and passes the data and callbacks.

- `NodeMap` draws nodes in columns as HTML cards over one SVG layer of lines, with its own pan, zoom and fit, one tab stop and arrow keys between cards, one card in focus that brings its lines forward, long columns folded into stacks that open in place and fold again, keeping the stack in view, framed columns lines can end on, and a list instead when asked or when there are too many nodes. It opens readable or, with `start="fit"`, whole, and keeps its view when the nodes change. Each card is described for screen readers by what it is about and where its lines go, and `onFocusChange` hears `null` each time the card in focus goes away while focus is elsewhere. A column's key in `opened` is its `id`, or its index, as a number, when it has none or an earlier column took it. Any node `id` works: the map's own stacks and frames never share its names. Its view maths and wheel zoom come from t3code's settings map, under MIT, credited in the new `THIRD-PARTY-NOTICES.md`, which the package ships.
- `PageList` lists the pages in groups, at the heading level the app gives, with a field that finds one, and the open page's sections.
- `PageView` draws one page: where it sits, its summary, facts, the files changed since it was written, links to other pages, and its sections through `DocSection`. Links in its text open a page, a file at a line or a range, or one of its sections, by its id or by its heading's name as GitHub makes it, and links that leave the app open through `onOpenLink`; any other link draws as text, so no link carries a real address, and it loads no image unless the app allows it.
- `FileTree` draws a codebase's files as an ARIA tree, with changed and withheld files marked. It reads `./`, `/`, `\` and `..` in paths one way, and keeps a file and a folder of one name apart.
- `SourceView` draws one file's lines, highlighted, with a short note pinned beside each range it describes, and says instead of the text when the file is loading, failed, missing, binary, too large, withheld or empty. It marks a line or a range and says when the line isn't there, keeps every note at the nearest line, and says when a file is too long to highlight. A Markdown file draws formatted, with a switch to its source; its links open files, lines or any of its own headings, in quotes and lists too, named from each heading's text as GitHub names them, or leave through `onOpenLink`, or draw as text, and it loads no image unless the app allows it.
- `FilePath` draws where a file sits, with its folders as buttons.

`NodeMap` and `FileTree` place what they draw through the object model, never a `style` attribute, so a `style-src 'self'` policy still holds. The playground gains the Code pages screen.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains FilePath, FileTree, NodeMap, PageList, PageView and SourceView, and its list of screens gains Code pages.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains FilePath, FileTree, NodeMap, PageList, PageView and SourceView, and its list of screens gains Code pages.
```
