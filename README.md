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

Oriel is being built in phases toward 1.0.0, as [docs/plans/v1.md](docs/plans/v1.md) says. 0.3.0 holds the run model
and its schemas, the Claude Code and snapshot adapters, the `oriel record` command, the hooks, the tokens, the
eleven components of a conversation, and the ten of decisions and status: `Ask`, `AskRow`, `AskList`, `Decided`,
`StatusWord`, `Elapsed`, `PhaseTrack`, `RunRow`, `ProseDiff` and `SelectionAsk`. Try them in the playground:

```sh
pnpm install
pnpm playground
```

## Install

Oriel isn't on npm. Each version is a [GitHub Release](https://github.com/kurvball/oriel/releases) with the package's
tarball attached:

```sh
pnpm add https://github.com/kurvball/oriel/releases/download/v<version>/kurvball-oriel-<version>.tgz
```

Oriel needs React 19, and Node 22.18 or later for `oriel record`.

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
