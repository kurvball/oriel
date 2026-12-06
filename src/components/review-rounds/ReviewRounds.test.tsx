import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { ReviewRounds } from './ReviewRounds.tsx';
import * as stories from './ReviewRounds.stories.tsx';

describe('ReviewRounds', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('numbers each round, says how it went in words, and what was said', () => {
    const { container } = render(
      <ReviewRounds
        title="Rename"
        limit={3}
        rounds={[{ outcome: 'back', said: 'Drops the filters.' }, { outcome: 'passed' }]}
      />,
    );
    const list = screen.getByRole('list', { name: 'Rename: its rounds' });
    expect([...list.querySelectorAll('li')].map((each) => each.textContent)).toEqual([
      'Round 1 · Sent back Drops the filters.',
      'Round 2 · Passed',
    ]);
    expect(screen.getByText('2 of 3 rounds')).toBeTruthy();
    expect(container.querySelector('[data-slot="review-rounds"]')?.getAttribute('data-outcome')).toBe(
      'passed',
    );
  });

  it('says when there are no rounds yet', () => {
    const { container } = render(<ReviewRounds title="Rename" rounds={[]} limit={3} />);
    expect(screen.getByText('No rounds yet')).toBeTruthy();
    expect(screen.queryByText('0 of 3 rounds')).toBeNull();
    expect(container.querySelector('[data-slot="review-rounds"]')?.hasAttribute('data-outcome')).toBe(false);
    expect(screen.queryByRole('list')).toBeNull();
  });
});
