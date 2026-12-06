---
'@kurvball/oriel': minor
---

`AgentRoster` and `ReviewRounds`. `AgentRoster` lists the agents at work, each with its role, model, what it does and is doing now, and its state in words (`RosterAgent`); an agent with work opens on its items (`RosterWork`), each with its rounds of review against the limit. `ReviewRounds` shows one item's review round by round: passed, sent back, under way or stopped, with what the reviewer said (`ReviewRound`, `RoundOutcome`).

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains AgentRoster and ReviewRounds.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains AgentRoster and ReviewRounds.
```
