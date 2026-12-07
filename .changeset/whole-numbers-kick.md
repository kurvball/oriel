---
'@kurvball/oriel': minor
---

Oriel installs Acta from npm, as `@kurvball/acta` 1.3.1 or a later 1.x, instead of carrying Acta 1.0.0 inside its package. Recordings gain what Acta added since 1.0.0, all optional: `oriel record` now writes who changed a document section (`changedBy`) when an agent's edit changed it, and the run model's types take Acta's new fields and events. `CANONICAL_VERSION` is now 2, so `canonical` keeps those fields too: a record that holds none of them gives the same form as before but for its `version`, so compare forms made by the same version. Scrubbing also takes a Windows project folder's user name out, as Acta 1.2.0 does. The release log now shows npm's own notices, such as the provenance link.

```announce
rehearse: contracts/record.rehearse.yaml — Acta comes from npm now, so the recording's contract covers the lockfile instead of the vendored tarball.
```
