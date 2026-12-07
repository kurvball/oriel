# Oriel

Oriel is a React UI library for AI products: the moments a person watches agents work, steps in and decides. Its
components draw a neutral run model (runs, turns, steps, asks and documents), so the same components serve a Claude
Code session, the Agent SDK, or an app that streams whole-text snapshots. It runs nothing itself: no agent loop, no
model call, no fetch.

[Docs](https://oriel.kurvball.ca) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) ·
[Changelog](CHANGELOG.md) · [AI policy](AI_POLICY.md)

## An example

A Claude Code session becomes a recording with one command:

```sh
pnpm exec oriel record session.jsonl > session.json
```

Replay it at any moment, and draw what an agent was doing then:

```tsx
import { LiveLine } from '@kurvball/oriel';
import { replay } from '@kurvball/oriel/core';
import '@kurvball/oriel/styles.css';

const model = replay(recording, '2026-01-15T12:00:02Z');
const turn = model.turns.at(-1);

export const Now = () => <LiveLine activity={turn?.steps.at(-1)?.label} started={turn?.started} />;
```

Every component renders plain markup whose parts carry `data-slot`. Use Oriel's stylesheet, or leave it out and style
the slots with your own CSS.

## Status

Oriel 1.0 is stable: names and shapes change only in a major release, with an upgrade guide. It holds the run model and
its schemas, the Claude Code and snapshot adapters, the `oriel record` command, six hooks, the tokens, and 29
components: a conversation, decisions and status, and documents and runs. Try each of them, and three screens built
from them, in the playground:

```sh
pnpm install
pnpm playground
```

## Install

Install Oriel from npm:

```sh
pnpm add @kurvball/oriel
```

With npm, `npm install @kurvball/oriel`. Oriel needs React 19, and Node 22.18 or later for `oriel record`.

Each version is published by Oriel's release workflow with
[provenance](https://docs.npmjs.com/generating-provenance-statements): its
[npm page](https://www.npmjs.com/package/@kurvball/oriel) names the commit and the workflow run that built it. Each is
also a [GitHub Release](https://github.com/kurvball/oriel/releases) with the package's tarball attached; versions up to
1.12.1 are there only.

Oriel carries Acta, the record it draws, inside its own package (`bundleDependencies`), so Acta comes with it rather
than as a package of its own. npm and pnpm install it that way; other package managers aren't tested.

## The name

An oriel is a bay window that juts out from an upper wall, usually of stone, to give a wider view: the window people
look through to see agents work. The project is Oriel and its package is `@kurvball/oriel`: Oriel is made by
[Kurvball](https://www.kurvball.ca) and ships under Kurvball's scope.

## Where to ask

Questions and ideas go to [Discussions](https://github.com/kurvball/oriel/discussions), bugs to the issue form, a new
component to the "Propose a component" form, and security problems to [SECURITY.md](SECURITY.md).

## Licence

MIT, © 2026 Kurvball. See [LICENSE](LICENSE). The licence covers the code, not the names Kurvball, Oriel, Ashlar,
Rehearse or Cast: a project built on Oriel that uses its name says it isn't affiliated with Kurvball.
