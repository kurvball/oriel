# Agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) first: setup, the checks, and the house rules (Ashlar at zero, no comments in
code, a story for every state, every visible word a prop, no private names).

## Working for an outside contributor

If you are an agent working for someone who doesn't maintain Oriel:

- follow [AI_POLICY.md](AI_POLICY.md), and tell the person you work for that it applies to them;
- never open an issue, a discussion or a pull request on your own: write the text, and let the person read, edit and
  send it;
- fill in the pull request template, including the "AI use" line.

## Checks before you push

- `pnpm install` sets `git config core.hooksPath scripts/hooks`, so the `commit-msg` hook runs the private-names guard
  on every commit message before the commit exists.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (one worker), `pnpm build`, `pnpm smoke`, and `pnpm docs:build` when the
  docs changed.
- `node scripts/private-names.ts --commits origin/main..HEAD` checks your commit messages, and
  `printf '%s\n%s' "$TITLE" "$BODY" | node scripts/private-names.ts --stdin` a pull request's title and body before you
  send them. CI checks both again, on every edit. No workflow reads comments, reviews, discussion posts or a release
  note edited by hand: pass each through `--stdin` before you post it.
- The Rehearse workflow compares the stories, flows and output contracts a pull request reaches with the base branch
  (`rehearse compare --affected --gate`); a changeset or a file outside the code reaches all of them, so most pull
  requests compare everything. Run it first with
  `pnpm exec rehearse compare --affected --base origin/main --announce-from changesets`, and say in the pull request
  what changed in the accessibility tree.

## Components

- A component is a folder in `src/components/`, and Ashlar treats it as a feature: no `useEffect`, no timers and no DOM
  queries there. Use a hook from `src/primitives/`, or add one, named for what it does.
- Each component folder holds the component, its stories (one per state, data in `args`, no randomness, no clock: pass
  `now`), its test, its stylesheet, its `index.ts` and its `reach.ts`, which walks the playground to its page.
- Every visible word is in the component's `words`, with a plain English default. Never write product copy into a
  component.
- Slots (`data-slot`) and state attributes are public API: a rename is a major release.

## Docs

Follow the docs standard: each page has a `type`, every code block a title and a full sentence before it, no "we",
"let's", "you should" or "like so", and link text that says where it goes. `pnpm lint` checks what a machine can.
Change the docs in the same pull request as the code, and paste only real output from a real run.

## Versions and releases

- Every change adds a changeset, without prompts: `pnpm changeset add --patch @kurvball/oriel -m "What changed, for
users."` (`--minor` or `--major` as RELEASING.md says), or `pnpm changeset --empty` when no user would notice.
- Never edit the version in `package.json` or `CHANGELOG.md` by hand. The release writes both.
- To release, follow [RELEASING.md](RELEASING.md) step by step.
- A JSON shape that changes is a major release and a new schema folder (`schema/v2/`), never an edit to a v1 schema.

## Private names

Oriel was designed beside private projects, and it is meant to be public. Those projects are private, so no tracked
file, path, commit message, branch name, pull request title or body names them, their products or their people.
`scripts/private-names.ts` fails CI and `pnpm lint` when a word is one of those names. It keeps only a SHA-256 hash of
each, so the names appear nowhere in the repository, the guard included, and its message names none of them. Reword
what it finds with a neutral name: "the harness", an app, `@acme/ui`. To reserve another name, add the hash of its
lowercase form (`printf %s <word> | sha256sum`).

Kurvball (https://www.kurvball.ca) is the project to point to; its repository is private, so never link it or name its
files. Ashlar, Rehearse, Cast and Acta may be named.

## Transcripts

Real Claude Code transcripts may hold secrets and personal data. Never commit one, or a recording made from one,
anywhere. Tests use the synthetic transcripts in `test/fixtures/`.

## Machine

Run heavy commands (tests, builds, the playground build, the docs build, browsers) one at a time, and tests with one
worker (`pnpm test` does).
