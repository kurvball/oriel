# Vendored

`kurvball-acta-1.0.0.tgz` is Acta 1.0.0, the run record Oriel's core comes from, as its GitHub Release ships it
(https://github.com/kurvball/acta/releases/tag/v1.0.0). It is MIT, Copyright (c) 2026 Kurvball, and its licence is
inside the tarball.

Acta isn't on npm, so Oriel carries it: `package.json` depends on Acta 1.0.0 and bundles it (`bundleDependencies`), and
the `overrides` in `pnpm-workspace.yaml` install that version from this file. Oriel's own package holds Acta, so Acta
installs with it. The dependency names a version, never this file: pnpm refuses a package from a registry that depends
on a local file. To move to a newer Acta, download its release tarball here, point the override at it and the dependency
at its version, remove the old one, and run `pnpm install` and `pnpm smoke`.
