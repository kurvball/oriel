import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Figure } from './Figure.tsx';
import * as stories from './Figure.stories.tsx';

describe('Figure', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('loads an image only from the app’s own origin, and says so in words otherwise', () => {
    const { rerender } = render(<Figure alt="Totals" src="/figures/basket.svg" />);
    expect(screen.getByRole('img', { name: 'Totals' }).tagName).toBe('IMG');
    rerender(<Figure alt="Totals" src="https://example.com/x.png" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Not loaded: Totals').tagName).toBe('P');
  });
});
