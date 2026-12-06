---
'@kurvball/oriel': patch
---

`PhasePlan`: `goTo` moves focus once for each count. Before, phases that reloaded, or a phase that left and came back, pulled focus back to the phase it was sent to, even from elsewhere on the page.
