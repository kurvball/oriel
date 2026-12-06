---
'@kurvball/oriel': minor
---

`NeedsInbox`: what needs the person across sessions, one row for each session (`InboxNeed`), grouped by what waiting blocks (`InboxWeight`: stopped, held or ahead) and, in each group, oldest first. Each row is a button named by its ask and described by the session, how long it has waited, why and what it costs; `onFollow` gets its `id`. A row out of reach says why, and the heading says how many sessions need the person, or that nothing does, in a status that stays in place.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains NeedsInbox.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains NeedsInbox.
```
