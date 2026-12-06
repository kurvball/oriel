---
'@kurvball/oriel': minor
---

`ReadAloudButton`: read a message or a summary aloud, and stop it. It is a toggle with `aria-pressed`, as an icon or with its words (`ReadAloudLook`), and says why when no voice is here or there is nothing to read. One thing reads at a time, and a reading stops when its text, its language (`lang`) or the host's speech changes, or when the button goes. It reads through a new host field, `speech` (`Speech`, `SpeakOptions`), which by default uses only the browser's voices on this device, in the text's language or the page's; an app with speech of its own gives it to the host.

Under a host's `Tip`, a control whose tip turns from a label into a note, or back, now stays the same element, so it keeps the keyboard focus.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains ReadAloudButton.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains ReadAloudButton.
```
