import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RECORDING = {
  version: 1,
  title: 'Fix the basket total',
  events: [
    {
      type: 'run.started',
      at: '2026-01-15T12:00:00Z',
      run: {
        id: 'r1',
        title: 'Fix the basket total',
      },
    },
    {
      type: 'turn.started',
      at: '2026-01-15T12:00:01Z',
      turn: {
        id: 't1',
        run: 'r1',
        speaker: {
          kind: 'person',
          name: 'Robin',
        },
      },
    },
    {
      type: 'turn.text',
      at: '2026-01-15T12:00:01Z',
      turn: 't1',
      text: 'Why is the basket total wrong?',
      mode: 'replace',
    },
    {
      type: 'turn.ended',
      at: '2026-01-15T12:00:01Z',
      turn: 't1',
      state: 'done',
    },
    {
      type: 'turn.started',
      at: '2026-01-15T12:00:02Z',
      turn: {
        id: 't2',
        run: 'r1',
        speaker: {
          kind: 'agent',
          name: 'Claude',
        },
      },
    },
    {
      type: 'step.started',
      at: '2026-01-15T12:00:03Z',
      turn: 't2',
      step: {
        id: 's1',
        kind: 'read',
        label: 'Read apps/web/basket/total.ts',
      },
    },
    {
      type: 'step.ended',
      at: '2026-01-15T12:00:05Z',
      step: 's1',
      state: 'ok',
    },
    {
      type: 'turn.text',
      at: '2026-01-15T12:00:09Z',
      turn: 't2',
      text: "The total subtracts a coupon's **amount** even when the coupon is a percentage.",
      mode: 'append',
    },
    {
      type: 'turn.ended',
      at: '2026-01-15T12:00:12Z',
      turn: 't2',
      state: 'done',
    },
    {
      type: 'run.state',
      at: '2026-01-15T12:00:12Z',
      run: 'r1',
      state: 'done',
    },
  ],
};

export const firstThread = (client: boolean): string =>
  [
    ...(client ? ["'use client';", ''] : []),
    "import { Thread } from '@kurvball/oriel';",
    "import { replay, type Recording } from '@kurvball/oriel/core';",
    "import recording from './first-thread.json';",
    '',
    'const model = replay(recording as Recording);',
    '',
    'export function FirstThread() {',
    '  return <Thread turns={model.turns} markdown="full" />;',
    '}',
    '',
  ].join('\n');

const TOKENS = ['../tokens.css', '../tokens/tokens.css'];

export function tokensText(): string {
  for (const path of TOKENS) {
    const file = fileURLToPath(new URL(path, import.meta.url));
    if (existsSync(file)) return readFileSync(file, 'utf8');
  }
  throw new Error("Oriel's tokens.css is missing from its package.");
}

const OWN = /^--oriel-(?!space-|radius-|text-|line-|target-|duration-|ease-)[a-z0-9-]+$/;

export function tokensIn(text: string, header: string): [string, string][] {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trim() === header);
  if (start === -1) throw new Error(`Oriel's tokens.css has no ${header} block`);
  const indent = /^\s*/.exec(lines[start]!)![0];
  const found: [string, string][] = [];
  for (const line of lines.slice(start + 1)) {
    if (line === `${indent}}`) break;
    const declared = /^\s*(--[a-z0-9-]+):\s*(.+);$/.exec(line);
    if (declared && OWN.test(declared[1]!)) found.push([declared[1]!, declared[2]!]);
  }
  return found;
}

const block = (selector: string, tokens: [string, string][], indent = ''): string[] => [
  `${indent}${selector} {`,
  ...tokens.map(([name, value]) => `${indent}  ${name}: ${value};`),
  `${indent}}`,
];

export function themeFile(tokens: string, classDark: boolean): string {
  const light = tokensIn(tokens, ':root {');
  const dark = tokensIn(tokens, "[data-theme='dark'] {");
  const lines = classDark
    ? [...block(":root, [data-theme='light']", light), '', ...block(".dark, [data-theme='dark']", dark)]
    : [
        ...block(":root, [data-theme='light']", light),
        '',
        '@media (prefers-color-scheme: dark) {',
        ...block(":root:not([data-theme='light'])", dark, '  '),
        '}',
        '',
        ...block("[data-theme='dark']", dark),
      ];
  return [
    "/* Oriel's colours, shadows and fonts, light and dark. Change any of them: these win over Oriel's defaults. */",
    '',
    ...lines,
    '',
  ].join('\n');
}
