import base from '../../../src/tokens/base.tokens.json' with { type: 'json' };
import light from '../../../src/tokens/light.tokens.json' with { type: 'json' };

type Group = { [key: string]: unknown };

const leaves = (group: Group, path: string[] = []): string[][] =>
  '$value' in group
    ? [path]
    : Object.entries(group)
        .filter(([key]) => !key.startsWith('$'))
        .flatMap(([key, child]) => leaves(child as Group, [...path, key]));

const cssName = (path: string[]): string =>
  path[0] === 'color' && path[1] === 'base'
    ? `--${path.slice(2).join('-')}`
    : path[0] === 'color'
      ? `--oriel-${path.slice(2).join('-')}`
      : `--oriel-${path.join('-')}`;

export function TokensScreen() {
  const colors = leaves(light as Group).map(cssName);
  const spaces = leaves((base as Group).space as Group, ['space']).map(cssName);
  const texts = leaves((base as Group).text as Group, ['text']).map(cssName);
  return (
    <article className="page">
      <h1>Tokens</h1>
      <p>Each value follows the theme controls above: scheme, contrast, density and text size.</p>
      <h2>Colours</h2>
      <ul className="swatches">
        {colors.map((name) => (
          <li key={name}>
            <span className="swatch" style={{ background: `var(${name})` }} aria-hidden="true" />
            <code>{name}</code>
          </li>
        ))}
      </ul>
      <h2>Space</h2>
      <ul className="scale">
        {spaces.map((name) => (
          <li key={name}>
            <span className="bar-sample" style={{ width: `var(${name})` }} aria-hidden="true" />
            <code>{name}</code>
          </li>
        ))}
      </ul>
      <h2>Text</h2>
      <ul className="scale">
        {texts.map((name) => (
          <li key={name} style={{ fontSize: `var(${name})` }}>
            <code>{name}</code> The agent read three files.
          </li>
        ))}
      </ul>
    </article>
  );
}
