---
'@kurvball/oriel': patch
---

`oriel init` changes nothing when a file it would write or edit leads outside the app's folder through a symbolic link, a dangling one included: it says which, and stops before writing anything.
