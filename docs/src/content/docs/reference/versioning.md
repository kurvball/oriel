---
title: Versions and releases
description: What Oriel promises between versions, what counts as breaking, and where each release lives.
type: reference
---

Oriel follows [semantic versioning](https://semver.org/spec/v2.0.0.html). Each version is published to npm as
`@kurvball/oriel`, with provenance that names the commit and the workflow run that built it. It is also a tag `vX.Y.Z`
and a GitHub Release with the package's tarball attached, and its changes are in the [changelog](/changelog/). Versions
up to 1.12.1 are GitHub Releases only.

## What is public API

- The exports from `@kurvball/oriel` and its subpaths: components, their props and their words, hooks, and the core's
  functions and types.
- Every `data-slot` name and state attribute a component renders.
- Every custom property in `tokens.css` and `theme.css`, and the theme attributes.
- The accessibility tree each story renders: its roles and accessible names.
- The `oriel` command, its options and its exit codes.
- The JSON in `schema/v1/`.

## What counts as breaking

| Change                                                                                     | Release |
| ------------------------------------------------------------------------------------------ | ------- |
| A public name removed or renamed; a role or accessible name changed for the same props     | major   |
| A new component, export, prop, word, slot, token, option or optional JSON field            | minor   |
| A fix that keeps every name, shape and meaning; a look that changes in the stylesheet only | patch   |

Before 1.0.0, a minor release may change a shape, and its changelog entry says so. From 1.0.0, a JSON shape that
changes is a major release and a new `schema/v2/`.

From 1.1.0, the record is Acta's, and it grows by Acta's rules: open within version 1, with new optional fields and
event types in minor releases. Oriel depends on Acta 1.x from npm, so a later Acta 1.x can add to the record without a
new Oriel. Acta's schemas describe it; Oriel's `schema/v1/` is 1.0's, frozen, and a recording 1.1
writes carries fields that schema doesn't take.

## Which versions get fixes

The latest minor version of the latest major version.
