import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FOLDER = fileURLToPath(new URL('../src/tokens/', import.meta.url));

type Group = { [key: string]: unknown };

interface Token {
  path: string[];
  type: string;
  value: unknown;
}

export function flatten(group: Group, path: string[] = [], type = ''): Token[] {
  const here = typeof group.$type === 'string' ? group.$type : type;
  if ('$value' in group) return [{ path, type: here, value: group.$value }];
  return Object.entries(group)
    .filter(([key]) => !key.startsWith('$'))
    .flatMap(([key, child]) => flatten(child as Group, [...path, key], here));
}

export function nameOf(path: string[]): string {
  const [first, second, ...rest] = path;
  if (first === 'color' && second === 'base') return `--${rest.join('-')}`;
  if (first === 'color' && second === 'oriel') return `--oriel-${rest.join('-')}`;
  if (first === 'shadcn') return `--${[second, ...rest].join('-')}`;
  return `--oriel-${path.join('-')}`;
}

function quoteFont(name: string): string {
  return /^[a-z-]+$/i.test(name) && !name.includes(' ') ? name : `'${name}'`;
}

interface Color {
  colorSpace: string;
  components: number[];
  alpha?: number;
}

interface Amount {
  value: number;
  unit: string;
}

interface Shadow {
  color: Color;
  offsetX: Amount;
  offsetY: Amount;
  blur: Amount;
  spread: Amount;
  inset?: boolean;
}

const colorOf = ({ colorSpace, components, alpha }: Color): string =>
  `${colorSpace}(${components.join(' ')}${alpha === undefined ? '' : ` / ${alpha}`})`;

const amountOf = ({ value, unit }: Amount): string => (value === 0 ? '0' : `${value}${unit}`);

const shadowOf = (shadow: Shadow): string => {
  if (typeof shadow.color !== 'object')
    throw new Error(`A shadow's colour can't be an alias: ${String(shadow.color)}`);
  return [
    shadow.inset ? 'inset' : '',
    amountOf(shadow.offsetX),
    amountOf(shadow.offsetY),
    amountOf(shadow.blur),
    amountOf(shadow.spread),
    colorOf(shadow.color),
  ]
    .filter(Boolean)
    .join(' ');
};

export function valueOf(token: Token): string {
  const { value } = token;
  if (typeof value === 'string' && /^\{.+\}$/.test(value))
    return `var(${nameOf(value.slice(1, -1).split('.'))})`;
  if (token.type === 'color' && value && typeof value === 'object') return colorOf(value as Color);
  if ((token.type === 'dimension' || token.type === 'duration') && value && typeof value === 'object') {
    const { value: amount, unit } = value as Amount;
    return `${amount}${unit}`;
  }
  if (token.type === 'cubicBezier' && Array.isArray(value)) return `cubic-bezier(${value.join(', ')})`;
  if (token.type === 'shadow' && value && typeof value === 'object')
    return (Array.isArray(value) ? (value as Shadow[]) : [value as Shadow]).map(shadowOf).join(', ');
  if (token.type === 'fontFamily' && Array.isArray(value)) return value.map(String).map(quoteFont).join(', ');
  return String(value);
}

const read = (name: string): Group =>
  JSON.parse(readFileSync(`${FOLDER}${name}.tokens.json`, 'utf8')) as Group;

function block(selector: string, tokens: Token[], indent = '  '): string {
  const lines = tokens.map((token) => `${indent}  ${nameOf(token.path)}: ${valueOf(token)};`);
  return [`${indent}${selector} {`, ...lines, `${indent}}`].join('\n');
}

export function tokensCss(load: (name: string) => Group = read): string {
  const base = flatten(load('base'));
  const light = flatten(load('light'));
  const dark = flatten(load('dark'));
  const parts = [
    block(':root', [...base, ...light]),
    block("[data-theme='light']", light),
    [
      '  @media (prefers-color-scheme: dark) {',
      block(":root:not([data-theme='light'])", dark, '    '),
      '  }',
    ].join('\n'),
    block("[data-theme='dark']", dark),
    block("[data-contrast='more']", flatten(load('contrast-more'))),
    block("[data-density='compact']", flatten(load('density-compact'))),
    block("[data-text-scale='large']", flatten(load('text-large'))),
    block("[data-text-scale='dense']", flatten(load('text-dense'))),
    block("[data-motion='reduced']", flatten(load('motion-reduced'))),
    [
      '  @media (prefers-reduced-motion: reduce) {',
      block(':root', flatten(load('motion-reduced')), '    '),
      '  }',
    ].join('\n'),
  ];
  return `@layer oriel.tokens {\n${parts.join('\n\n')}\n}\n`;
}

export function themeCss(load: (name: string) => Group = read): string {
  const light = flatten(load('light'));
  const colors = light.filter((token) => token.path[0] === 'color' && token.path[1] === 'oriel');
  const shadows = light.filter((token) => token.path[0] === 'shadow');
  const eases = flatten(load('base')).filter((token) => token.path[0] === 'ease');
  const lines = [
    ...colors.map((token) => `  --color-oriel-${token.path.slice(2).join('-')}: var(${nameOf(token.path)});`),
    ...shadows.map(
      (token) => `  --shadow-oriel-${token.path.slice(1).join('-')}: var(${nameOf(token.path)});`,
    ),
    ...eases.map((token) => `  --ease-oriel-${token.path.slice(1).join('-')}: var(${nameOf(token.path)});`),
    '  --font-sans: var(--oriel-font-sans);',
    '  --font-serif: var(--oriel-font-serif);',
    '  --font-mono: var(--oriel-font-mono);',
  ];
  return `@theme inline {\n${lines.join('\n')}\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(`${FOLDER}tokens.css`, tokensCss());
  writeFileSync(`${FOLDER}theme.css`, themeCss());
  process.stdout.write('Wrote src/tokens/tokens.css and src/tokens/theme.css from the token files.\n');
}
