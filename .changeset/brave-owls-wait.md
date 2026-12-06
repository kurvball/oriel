---
'@kurvball/oriel': minor
---

`NeedsBanner`: what needs the person, most pressing first, for the place above a composer. The first need is now, with its ask, why it waits, what waiting costs, and a split button: its main action and a menu of the rest (`Need`, `NeedAction` and what it `does`: open, answer, tell, later or the app's own). The others fold under a count, beside the lead's summary and the needs set aside until later (`SetAside`). It also says whom a teammate's need waits on, what just closed and what comes next, when nothing needs the person, and when what needs them can't be loaded.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains NeedsBanner.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains NeedsBanner.
```
