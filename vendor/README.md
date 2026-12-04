# Vendored

`kurvball-acta-1.0.0.tgz` is Acta 1.0.0, the run record Oriel's core comes from, as its GitHub Release ships it
(https://github.com/kurvball/acta/releases/tag/v1.0.0). It is MIT, Copyright (c) 2026 Kurvball, and its licence is
inside the tarball.

Acta isn't on npm and its repository is private, so Oriel carries it: `package.json` depends on this file and bundles
it (`bundleDependencies`), so Oriel's own tarball holds Acta and installs with no access to Acta's repository. To move
to a newer Acta, download its release tarball here, point the dependency at it, remove the old one, and run
`pnpm install` and `pnpm smoke`.
