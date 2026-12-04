---
'@kurvball/oriel': minor
---

`oriel init` sets Oriel up in a React 19 app: it imports Oriel's stylesheet into the app's CSS (with its Tailwind theme in a Tailwind 4 app, and the CSS a shadcn `components.json` names), writes `oriel-theme.css` with Oriel's colours and fonts to change, light and dark (under `.dark` in a shadcn app), and writes a first component, `FirstThread`, with the recording it replays. It only adds lines, never replaces a file, and takes `--dry-run` and `--json` (schema/v1/init.schema.json).
