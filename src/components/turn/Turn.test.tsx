import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ANSWERED, NOW } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Turn } from './Turn.tsx';
import * as stories from './Turn.stories.tsx';

describe('Turn', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is an article named by its speaker, with its steps folded and its text drawn', () => {
    render(<Turn turn={ANSWERED} now={NOW} markdown="full" paced={false} />);
    const article = screen.getByRole('article', { name: 'Claude' });
    expect(article.dataset.speaker).toBe('agent');
    expect(screen.getByRole('button', { name: 'Worked for 1m 3s · 6 steps' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'ts code' })).toBeTruthy();
  });

  it('says a stopped or failed turn in words', () => {
    const { rerender } = render(<Turn turn={{ ...ANSWERED, state: 'stopped' }} now={NOW} paced={false} />);
    expect(screen.getByText('Stopped before it finished.')).toBeTruthy();
    rerender(
      <Turn turn={{ ...ANSWERED, state: 'failed' }} now={NOW} paced={false} words={{ failed: 'Broke.' }} />,
    );
    expect(screen.getByText('Broke.')).toBeTruthy();
  });
});
