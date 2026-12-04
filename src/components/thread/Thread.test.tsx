import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Thread } from './Thread.tsx';
import * as stories from './Thread.stories.tsx';

describe('Thread', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a log of turns, with a way back to the latest when the person scrolled away', () => {
    const { rerender } = render(<Thread turns={[]} following />);
    expect(screen.getByRole('log', { name: 'Conversation' }).textContent).toBe('No messages yet.');
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
    rerender(<Thread turns={[]} following={false} words={{ jump: 'Back to now' }} />);
    expect(screen.getByRole('button', { name: 'Back to now' })).toBeTruthy();
  });
});
