---
'@kurvball/oriel': minor
---

`KeyField`: the form for one secret key an agent's work needs, inside the app's own dialog. It says what the key is, what it is for, the name it is saved as, where to find it and what keeps it, and hides the key until Show the key is pressed. The key stays in the field, out of the page's markup and Oriel's state. Save the key stays out of reach until a key is there, or while `unavailable` says why; `check` refuses a key before it leaves the field; and `onSave` gets the key, trimmed, and returns or resolves to why it was refused (`KeyRefusal`). Saved, the field forgets the key; refused, it keeps it and says why.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains KeyField.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains KeyField.
```
