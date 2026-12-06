---
'@kurvball/oriel': minor
---

Tokens for a desktop app: a denser text scale (`data-text-scale="dense"`), shadows (`--oriel-shadow-sm`, `-md`, `-lg`), motion (`--oriel-duration-fast`, `-medium`, `-slow` and `-breathe`, `--oriel-ease-out` and `--oriel-ease-in-out`; `-fast`, `-medium` and `-slow` take no time under reduced motion), the needs-you ink (`--oriel-waiting-ink`), and shadcn's `--radius`, `--sidebar` and `--chart` variables, so shadcn's components take Oriel's look. The Tailwind theme adds the `shadow-oriel-*`, `ease-oriel-*` and `oriel-waiting-ink` utilities, the `oriel-theme.css` that `oriel init` writes now carries the shadows and the ink, and the Steps chevron turns on `--oriel-ease-out`.

```announce
rehearse: src/components/*/reach.ts — The playground's theme controls gain the Dense text scale.
rehearse: playground/screens/*/reach.ts — The playground's theme controls gain the Dense text scale, and its Tokens screen lists the new tokens.
```
