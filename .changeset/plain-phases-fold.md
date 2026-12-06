---
'@kurvball/oriel': minor
---

`PhasePlan`: a plan of phases that fold, each opening on what it is about, its items and its tries. Each phase is a heading with a button named by its number and title and described by where it stands (`PlanPhase`: merged, waiting, approved, building, ready, stopped or later); the phases under way open first, Open all and Fold all open or fold every one, and `goTo` opens a phase and moves focus to it. Items (`PlanItem`) and tries (`PlanTry`) say their state in words, and `onAsk` asks about a phase or an item (`PlanAsk`).

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains PhasePlan.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains PhasePlan.
```
