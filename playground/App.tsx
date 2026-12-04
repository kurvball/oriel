import { useRef } from 'react';
import { ComponentPage } from './ComponentPage.tsx';
import { useRouteFocus } from './primitives/useRouteFocus.ts';
import { hrefOf, useRoute } from './primitives/useRoute.ts';
import { SCREENS } from './screens.ts';
import { ENTRIES } from './stories.ts';
import { ThemeControls } from './ThemeControls.tsx';

function Home() {
  return (
    <article className="page">
      <h1>Oriel playground</h1>
      <p>
        Every component has a page with each of its stories, one at a time. The screens put the components
        together on recorded runs.
      </p>
    </article>
  );
}

function Missing() {
  return (
    <article className="page">
      <h1>Nothing here</h1>
      <p>
        <a href={hrefOf()}>Back to the start</a>
      </p>
    </article>
  );
}

function View() {
  const [kind, slug, story] = useRoute();
  if (kind === undefined) return <Home />;
  if (kind === 'c') {
    const entry = ENTRIES.find((each) => each.slug === slug);
    return entry ? <ComponentPage entry={entry} story={story} /> : <Missing />;
  }
  const screen = kind === 's' ? SCREENS.find((each) => each.slug === slug) : undefined;
  return screen ? <screen.Screen /> : <Missing />;
}

function titleOf(kind: string | undefined, slug: string | undefined): string {
  const name =
    kind === 'c'
      ? ENTRIES.find((each) => each.slug === slug)?.name
      : kind === 's'
        ? SCREENS.find((each) => each.slug === slug)?.name
        : undefined;
  return name ? `${name} · Oriel playground` : 'Oriel playground';
}

export function App() {
  const route = useRoute();
  const main = useRef<HTMLElement>(null);
  useRouteFocus(main, route.join('/'), titleOf(route[0], route[1]));
  return (
    <div className="shell">
      <button type="button" className="skip" onClick={() => main.current?.focus()}>
        Skip to the content
      </button>
      <header className="bar">
        <a href={hrefOf()} className="brand">
          Oriel
        </a>
        <ThemeControls />
      </header>
      <nav aria-label="Playground" className="side">
        <h2>Screens</h2>
        <ul>
          {SCREENS.map((screen) => (
            <li key={screen.slug}>
              <a href={hrefOf('s', screen.slug)}>{screen.name}</a>
            </li>
          ))}
        </ul>
        <h2>Components</h2>
        <ul>
          {ENTRIES.map((entry) => (
            <li key={entry.slug}>
              <a href={hrefOf('c', entry.slug)}>{entry.name}</a>
            </li>
          ))}
        </ul>
      </nav>
      <main className="content" id="content" ref={main} tabIndex={-1}>
        <View />
      </main>
    </div>
  );
}
