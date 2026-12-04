import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { StatusWord } from './StatusWord.tsx';
import * as stories from './StatusWord.stories.tsx';

describe('StatusWord', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('pairs its mark with a word, its own or yours', () => {
    const { container, rerender } = render(<StatusWord status="going-ahead" />);
    expect(container.textContent).toBe('Going ahead');
    expect(container.querySelector('[data-status="going-ahead"]')).toBeTruthy();
    rerender(<StatusWord status="blocked" words={{ statuses: { blocked: 'Gate' } as never }} />);
    expect(screen.getByText('Gate')).toBeTruthy();
  });
});
