---
'@kurvball/oriel': minor
---

Tips, cards and menus can come from the host: `HostProvider` takes `Tip`, `Card` and `Menu` components (`TipProps`, `TipLook`, `CardProps`, `MenuProps`, `MenuGroup`, `MenuItem`, `TriggerProps`), so the ones Oriel's next components open can be the app's own, such as shadcn's `Tooltip`, `HoverCard` and `DropdownMenu` on Base UI. Without them, Oriel draws a plain tip and card on hover and focus, and a menu in the browser's popover layer. `Host` gains three fields, so code that builds a whole `Host` by hand, rather than passing part of one to `HostProvider`, adds them as `null`. A button that can't be used now keeps any description it was given beside its reason.
