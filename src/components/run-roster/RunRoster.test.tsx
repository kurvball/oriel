import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { RunRoster } from './RunRoster.tsx';
import * as stories from './RunRoster.stories.tsx';

describe('RunRoster', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('nests each run under the one that started it, and says what a working run does', () => {
    const { args } = stories.default;
    render(<RunRoster {...(args as Parameters<typeof RunRoster>[0])} />);
    const items = screen.getAllByRole('listitem');
    expect(
      items.map((item) => item.querySelector('[data-slot="run-row"]')?.getAttribute('data-depth')),
    ).toEqual(['0', '1', '2', '1']);
    expect(screen.getByText('Editing apps/web/basket/gift.tsx')).toBeTruthy();
    expect(screen.getByText('Blocked')).toBeTruthy();
    expect(items[0]!.querySelectorAll(':scope > ul > li')).toHaveLength(2);
  });

  it('places runs whose parents loop, as roots', () => {
    const run = { state: 'done' as const, started: '2026-01-15T12:00:00Z' };
    render(
      <RunRoster
        runs={[
          { ...run, id: 'a', title: 'A', parent: 'b' },
          { ...run, id: 'b', title: 'B', parent: 'a' },
        ]}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
