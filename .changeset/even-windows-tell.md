---
'@kurvball/oriel': minor
---

`UsageWindow` and `UsageMeter`. `UsageWindow` shows one usage window of a subscription the agents run on: its name, how much is used, when it resets, and where agents stop to keep the rest for the person, saying near the limit, stopped or used up in words as well as colour (`UsageState`, `stateOfUsage`). `UsageMeter` is its bar: a `meter` with its value in numbers and words, its state in words and colour, and a mark where agents stop.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains UsageMeter and UsageWindow.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains UsageMeter and UsageWindow.
```
