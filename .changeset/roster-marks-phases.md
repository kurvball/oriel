---
'@kurvball/oriel': minor
---

`AgentRoster` takes a `mark` and a `where` on each agent, and a `phase` on each item of its work. The mark, any node such as the app's sign for the agent, leads its name and is hidden from a screen reader; `where` says where it works, such as a repository, on a line of its own (`agent-roster-mark`, `agent-roster-where`). An item with a phase says it before its state, as in "Phase 2 · Building", through the new words `phased` and `where`, so one agent's items can span the phases of a plan. A new story, MarksAndPhases, shows them.
