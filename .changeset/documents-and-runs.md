---
'@kurvball/oriel': major
---

1.0: the API is stable. Documents and runs join it: `Document` (sections that say what changed, Copy as Markdown), `DocSection`, `Callout`, `Quote`, `Figure`, `FileList`, `RunRoster` (agents at a glance) and `RunTree` (runs and their sub-agents as a tree with lanes, moved through with the arrow keys), and `runTree` and `markdownFromDoc` in the core. A run can say what it was told, without the text: its optional `told` names a role by id, version and hash, the hash of its rendering, and the engine it was rendered for, an optional field in the v1 schemas. The package ships an agent skill at `skill/oriel/SKILL.md`. The playground gains the Side pane screen. One name from 0.3 changes: a snapshot frame's `stage` is now `activity`. The [upgrade guide](https://oriel.kurvball.ca/upgrade/v1/) says what to change from 0.2 and from 0.3.
