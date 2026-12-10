---
'@kurvball/oriel': minor
---

`Thread` and `Turn` take `look="daybook"`, a conversation that reads like a day's notes: the person's words in a bubble on the right and the agent's across the page, a line at each new day once the turns span more than one (Today, Yesterday, then the date), and, under a settled turn, its time with a read-aloud and a copy button shown on hover and focus. The speaker's name moves into the turn's name with its time. `Turn` also takes a `quote`, the words it answers. Two new components draw the joints between turns, through `renderTurn`: `PhaseJoint`, where one phase of the work ends and the next begins, kept in view while its turns scroll, and `ThreadCleared`, where the person cleared the conversation, with a button that shows the earlier turns again. New words: `Thread`'s `today`, `yesterday` and `day`, and `Turn`'s `quoted`, `at`, `time`, `copy` and `copied`. The stack look is unchanged. New stories: `Thread`'s Daybook and DaybookAcrossDays, `Turn`'s Daybook, DaybookPerson, DaybookTeammate and DaybookStreaming, `PhaseJoint`'s Fresh, WithoutNotes, Stopped and Untitled, and `ThreadCleared`'s Cleared, Revealed, Earlier and WithoutToggle.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains ChangedFiles, Checklist, PhaseJoint and ThreadCleared, and the pages of AgentRoster, AttentionMark, Markdown, Thread, Turn and WorkLink list their new stories.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains ChangedFiles, Checklist, PhaseJoint and ThreadCleared.
```
