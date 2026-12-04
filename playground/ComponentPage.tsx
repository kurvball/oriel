import { HostProvider } from '@kurvball/oriel';
import { hrefOf } from './primitives/useRoute.ts';
import type { Entry } from './stories.ts';

export function ComponentPage({ entry, story: wanted }: { entry: Entry; story?: string }) {
  const story = entry.stories.find((each) => each.slug === wanted) ?? entry.stories[0];
  const Component = entry.component;
  return (
    <article className="page">
      <h1>{entry.name}</h1>
      <nav aria-label={`${entry.name} stories`} className="stories">
        <ul>
          {entry.stories.map((each) => (
            <li key={each.slug}>
              <a href={hrefOf('c', entry.slug, each.slug)} aria-current={each === story ? 'page' : undefined}>
                {each.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {story && (
        <section className="story" aria-labelledby="story-name">
          <h2 id="story-name">{story.name}</h2>
          <div
            key={`${entry.slug}--${story.slug}`}
            className="frame"
            data-story={`${entry.slug}--${story.slug}`}
          >
            <HostProvider>
              {story.render ? story.render(story.args) : <Component {...story.args} />}
            </HostProvider>
          </div>
        </section>
      )}
    </article>
  );
}
