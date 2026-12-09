import assert from 'node:assert/strict';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const KEEP = process.argv.includes('--keep');

function run(command: string, args: string[], cwd: string): SpawnSyncReturns<string> {
  return spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function must(command: string, args: string[], cwd: string): string {
  const done = run(command, args, cwd);
  assert.equal(done.status, 0, `${command} ${args.join(' ')} failed:\n${done.stderr}${done.stdout}`);
  return done.stdout;
}

const FILES = [
  'dist/index.js',
  'dist/index.d.ts',
  'dist/core/index.js',
  'dist/primitives/index.js',
  'dist/cli/oriel.js',
  'dist/styles.css',
  'dist/tokens.css',
  'dist/theme.css',
  'schema/v1/recording.schema.json',
  'schema/v1/view-model.schema.json',
  'skill/oriel/SKILL.md',
  'LICENSE',
  'README.md',
  'CHANGELOG.md',
  'THIRD-PARTY-NOTICES.md',
];

const LEFT_OUT = /\.(test|stories)\.(js|d\.ts)$|\/reach\.(js|d\.ts)$/;

const IMPORTS = [
  "import { renderToString } from 'react-dom/server';",
  "import { createElement } from 'react';",
  "import { LiveLine, HostProvider } from '@kurvball/oriel';",
  "import { CANONICAL_VERSION, canonical, replay, fromClaudeCode, formatElapsed } from '@kurvball/oriel/core';",
  "import { useFollow, useNow } from '@kurvball/oriel/hooks';",
  "if (typeof useFollow !== 'function' || typeof useNow !== 'function' || typeof fromClaudeCode !== 'function') process.exit(1);",
  "if (replay([]).runs.length !== 0 || formatElapsed(63000) !== '1m 3s') process.exit(1);",
  'if (canonical({ version: 1, events: [] }).version !== CANONICAL_VERSION) process.exit(1);',
  "const html = renderToString(createElement(HostProvider, null, createElement(LiveLine, { activity: 'Reading', started: 0, now: 12000 })));",
  "if (!html.includes('data-slot=\"live-line\"') || !html.includes('12s')) { console.error(html); process.exit(1); }",
].join('\n');

function walk(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)],
  );
}

function smoke(): void {
  const work = mkdtempSync(join(tmpdir(), 'oriel-smoke-'));
  try {
    must('pnpm', ['pack', '--pack-destination', work], ROOT);
    const tarball = readdirSync(work).find((name) => name.endsWith('.tgz'));
    assert.ok(tarball, 'pnpm pack wrote no tarball');
    const project = join(work, 'project');
    mkdirSync(project);
    writeFileSync(
      join(project, 'package.json'),
      `${JSON.stringify({ name: 'smoke', private: true, type: 'module' }, null, 2)}\n`,
    );
    must(
      'npm',
      [
        'install',
        '--no-audit',
        '--no-fund',
        '--no-package-lock',
        join(work, tarball),
        'react@19',
        'react-dom@19',
      ],
      project,
    );
    const installed = join(project, 'node_modules', '@kurvball', 'oriel');
    for (const file of FILES) assert.ok(existsSync(join(installed, file)), `the package has no ${file}`);
    const shipped = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
      bundleDependencies?: string[];
      bundledDependencies?: string[];
    };
    assert.equal(
      shipped.bundleDependencies ?? shipped.bundledDependencies,
      undefined,
      'the package bundles nothing: Acta comes from npm',
    );
    assert.ok(!existsSync(join(installed, 'node_modules')), 'nothing is nested inside the installed package');
    const acta = JSON.parse(
      readFileSync(
        createRequire(realpathSync(join(installed, 'package.json'))).resolve('@kurvball/acta/package.json'),
        'utf8',
      ),
    ) as { version: string };
    assert.match(acta.version, /^1\.\d+\.\d+$/, 'Acta 1 installs from npm with Oriel');
    const local = Object.entries(shipped.dependencies).filter(([, spec]) => !/^[\d^~]/.test(spec));
    assert.deepEqual(local, [], 'every dependency is a version range, which pnpm accepts from a registry');
    const leaked = walk(join(installed, 'dist')).filter((file) => LEFT_OUT.test(file));
    assert.deepEqual(leaked, [], 'stories, tests and reach scripts stay out of the package');
    const styles = readFileSync(join(installed, 'dist/styles.css'), 'utf8');
    assert.ok(!styles.includes('@import'), 'dist/styles.css holds every import inlined');
    assert.ok(
      !existsSync(join(project, 'node_modules', '@base-ui', 'react')),
      'the main entry needs no optional peer',
    );
    must(process.execPath, ['--input-type=module', '-e', IMPORTS], project);
    const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string };
    const bin = join(project, 'node_modules', '.bin', 'oriel');
    assert.equal(must(bin, ['--version'], project).trim(), manifest.version);
    assert.match(must(bin, ['help'], project), /^Usage: oriel <command>/);
    assert.equal(run(bin, ['nope'], project).status, 2, 'an unknown command exits with 2');
    cpSync(join(ROOT, 'test/fixtures/transcripts/forked'), join(project, 'forked'), { recursive: true });
    const recorded = run(bin, ['record', 'forked/session.jsonl', '--compact'], project);
    assert.equal(recorded.status, 0, recorded.stderr);
    const recording = JSON.parse(recorded.stdout) as { version: number; events: { type: string }[] };
    assert.equal(recording.version, 1);
    assert.equal(recording.events.filter((event) => event.type === 'run.started').length, 3);
    assert.match(recorded.stderr, /2 sub-agents/);
    const listed = JSON.parse(must(bin, ['list', '--json'], project)) as { components: { name: string }[] };
    assert.ok(
      listed.components.some((each) => each.name === 'Thread'),
      'oriel list names Thread',
    );
    assert.match(must(bin, ['show', 'Thread'], project), /^Thread, from @kurvball\/oriel/);
    mkdirSync(join(project, 'src'));
    writeFileSync(join(project, 'src/index.css'), 'body {}\n');
    const initialised = JSON.parse(must(bin, ['init', '--json'], project)) as { files: { change: string }[] };
    assert.deepEqual(
      initialised.files.map((file) => file.change),
      ['write', 'edit', 'write', 'write'],
      'oriel init writes the theme and the first component, and edits the CSS',
    );
    assert.match(readFileSync(join(project, 'src/oriel-theme.css'), 'utf8'), /--oriel-working: oklch/);
    const served = spawnSync(bin, ['mcp'], {
      cwd: project,
      encoding: 'utf8',
      input: `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })}\n`,
    });
    const tools = (JSON.parse(served.stdout.trim()) as { result: { tools: { name: string }[] } }).result
      .tools;
    assert.deepEqual(
      tools.map((tool) => tool.name),
      ['list', 'show', 'record'],
      'oriel mcp lists its tools, the record schema resolved from Acta',
    );
    assert.ok(!existsSync(join(project, 'node_modules', 'shiki')), 'the main entry needs no optional peer');
    must('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock', 'shiki@4'], project);
    const highlight = [
      "import { createHighlighter } from '@kurvball/oriel/highlight';",
      "const colour = await createHighlighter([import('@shikijs/langs/typescript')]);",
      "const { lines } = await colour('const total = 1;', 'typescript');",
      "if (!lines[0].some((part) => part.token === 'token-keyword')) { console.error(JSON.stringify(lines)); process.exit(1); }",
    ].join('\n');
    must(process.execPath, ['--input-type=module', '-e', highlight], project);
    must('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock', '@base-ui/react@1'], project);
    const selection = [
      "import { renderToString } from 'react-dom/server';",
      "import { createElement } from 'react';",
      "import { SelectionAsk } from '@kurvball/oriel/selection-ask';",
      "const html = renderToString(createElement(SelectionAsk, { onAsk: () => {}, selection: null }, createElement('p', null, 'Words')));",
      'if (!html.includes(\'data-slot="selection-ask"\')) { console.error(html); process.exit(1); }',
    ].join('\n');
    must(process.execPath, ['--input-type=module', '-e', selection], project);
    process.stdout.write(
      `The ${tarball} tarball installs, every entry loads with Acta from npm, ./highlight colours code, ./selection-ask loads with Base UI, the agent skill ships, and oriel record, list, show, mcp and init run in a fresh project.\n`,
    );
  } finally {
    if (KEEP) process.stdout.write(`Kept ${work}\n`);
    else rmSync(work, { recursive: true, force: true });
  }
}

smoke();
