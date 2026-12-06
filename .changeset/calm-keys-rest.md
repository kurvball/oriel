---
'@kurvball/oriel': minor
---

`KeyField`: the form for one secret key an agent's work needs, inside the app's own dialog. It says what the key is, what it is for, the name it is saved as, where to find it and what keeps it; hides the key until Show the key is pressed; keeps Save the key out of reach until a key is there; refuses a key `check` refuses, or says why the app couldn't save it (`refused`); and hands the key, trimmed, only to `onSave`.

```announce
rehearse: src/components/*/reach.ts — The playground's list of components gains KeyField.
rehearse: playground/screens/*/reach.ts — The playground's list of components gains KeyField.
```
