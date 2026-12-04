# Contributing to Oriel

Thank you for helping. This file says what is likely to be accepted, how to set up, the house rules, and how a change
gets merged. By taking part, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md) and the [AI policy](AI_POLICY.md).
For a security problem, don't open an issue: see [SECURITY.md](SECURITY.md).

## What is likely to be accepted

- A fix for a bug that has an issue, with a test or a story that shows it.
- An accessibility fix: a missing name, a wrong role, focus that goes astray, a status that colour alone carries.
- Docs that are wrong, unclear or missing.
- A new component, slot or variant only after its proposal passes the belongs test below and its issue is labelled
  `accepted`. Oriel stays small on purpose: it draws agent work and runs nothing. Proposals that make it fetch, run
  agents, hold state stores or own an app's screens won't be taken.

## Before you write code

1. A question goes to [Discussions › Q&A](https://github.com/kurvball/oriel/discussions), and an idea to Discussions ›
   Ideas. When the maintainer agrees with an idea, they open an issue labelled `accepted`.
2. A bug goes to the bug form, which labels it `needs-triage`.
3. A new component goes to the "Propose a component" form, which labels it `proposal`.
4. To take an issue, say so on it. If nobody has replied within 7 days, it's yours.

A pull request links its bug or its accepted issue. Docs fixes and typos need no issue.

## The belongs test

A component, a slot or a variant belongs in Oriel when all four hold:

1. It draws the run model or a moment any agent product has (a run, a turn, a step, an ask, a document), not one
   product's own concept.
2. Every visible word is a prop, with a plain English default and no product's copy.
3. It takes the run model or plain props, never a product's own types or events.
4. A second product could use it, or it closes one of Oriel's six gaps: asks across runs, run trees, living documents,
   a neutral run model, desktop hosts, and fixtures for multi-agent runs.

If any fails, it stays in the product, built from Oriel's hooks, tokens and slots. A clear pass needs no sign-off. The
maintainer decides a borderline case, and any change to an existing component's slots or data attributes, which are
public API.

An accepted component lands with one story per state, a playground page and its reach script, Ashlar at zero, a clean
Rehearse comparison, its reference entry, and a `minor` changeset.

## How fast you'll hear back

- An issue or a pull request gets a first reply within 7 days.
- An issue labelled `needs-info` closes after 14 days without an answer; reopen it any time.
- A pull request closes after 30 days without a response to a review.
- A security report: see [SECURITY.md](SECURITY.md).

## Set up

You need Node 22.18 or later, Git, and pnpm (the version `packageManager` names in `package.json`).

```sh
git clone https://github.com/kurvball/oriel.git
cd oriel
pnpm install
pnpm playground
```

| Command           | What it does                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `pnpm playground` | Starts the playground: a page per component, every story of it, and the gate screens.                        |
| `pnpm build`      | Builds `dist/`: JavaScript, type declarations and the stylesheets.                                           |
| `pnpm test`       | Runs the tests with Vitest, one worker. Every story renders in jsdom with axe.                               |
| `pnpm lint`       | Checks private names, no Ashlar baseline and the docs' voice, then runs Prettier, oxlint and `ashlar check`. |
| `pnpm typecheck`  | Runs `tsc --noEmit`.                                                                                         |
| `pnpm smoke`      | Packs Oriel, installs the tarball in a fresh project, loads every export and runs `oriel record` there.      |
| `pnpm docs:build` | Builds the docs site, and fails on any warning or on any internal link or anchor that leads nowhere.         |
| `pnpm tokens`     | Writes `src/tokens/tokens.css` and `theme.css` from the token files; a test fails when they drift.           |

All of them pass before a pull request is merged, and CI runs them on Node 22 and 24. CI also renders every story in
Chromium and WebKit, in light and dark, with axe.

## House rules

### Ashlar at zero

Oriel checks its own code with [Ashlar](https://github.com/kurvball/ashlar), and every rule holds at zero: there is no
`ashlar.baseline.json`, and CI fails if one appears. Each component folder is a feature, so it holds no `useEffect`, no
timer and no DOM query: those live in a named hook in `src/primitives/`. A pull request that breaks a rule fixes the
code, never the baseline.

### No comments in code

Ashlar's `no-comment` rule fails on any comment in code, tests included. If a line needs explaining, give it a better
name, or write a test that shows what it does. Props are documented on the docs site, and a check fails a prop that has
no row in its reference page.

### A story for every state

Every state a component can show is a story: its data in `args`, no network, no randomness, and no clock (pass
`now`). Stories are frozen moments; motion is tested in the hooks' tests. Export names never change, since a story's id
is its file and its export.

### Every visible word is a prop

Each component takes `words`, a partial of its word set, with plain English defaults. No product's voice lives here.

### Slots are public API

Each named part of a component's markup carries `data-slot`, and its state carries `data-*` attributes. Apps style
them and tests reach them, so renaming one is a major release.

### No private names

Oriel was designed beside private projects, and it is meant to be public. No file, path, commit message, branch name,
pull request title or body names them. `scripts/private-names.ts` keeps only a SHA-256 hash of each name and fails CI
when one appears. [AGENTS.md](AGENTS.md) says how to check before you push.

### No real transcripts

A Claude Code transcript may hold secrets and personal data. Tests and examples use the synthetic transcripts in
`test/fixtures/`; never commit a real one, or a recording made from one.

### Docs in the same pull request

A change that users see, run or read changes the docs in the same pull request, by the docs standard in
[AGENTS.md](AGENTS.md#docs). `pnpm lint` checks what a machine can. A major change also adds its entry to the next
major's upgrade guide, in `docs/src/content/docs/upgrade/`; CI fails without it.

### Commit messages

Say what changed, in plain words, as one sentence. No prefixes such as `feat:`, and no ticket numbers. If the title
can't say why, the body does.

### Versions and the changelog

Every pull request that changes what a user sees adds a changeset: `pnpm changeset`, or without prompts
`pnpm changeset add --patch @kurvball/oriel -m "..."`. A change nobody would notice adds an empty one,
`pnpm changeset --empty`. CI fails a pull request that has neither, except one that touches only `docs/`. Never edit the
version in `package.json` or `CHANGELOG.md` by hand: the release does both. [RELEASING.md](RELEASING.md) says how a
release goes and what counts as breaking. Thank an outside contributor by handle in the changeset.

## Branches and pull requests

- One change per pull request, from its own branch off `main`, with the template filled in, CI green and a changeset.
- A pull request is merged with a merge commit: no squash and no rebase, so every commit keeps its message.
- "Allow edits by maintainers" stays on, so the maintainer can finish a branch.
