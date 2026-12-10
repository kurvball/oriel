import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { ThreadCleared } from './ThreadCleared.tsx';
import * as stories from './ThreadCleared.stories.tsx';

const time = () => '11:40';

describe('ThreadCleared', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says when the conversation was cleared and who still has it, and shows it again', () => {
    const onRevealedChange = vi.fn();
    const { rerender } = render(
      <ThreadCleared
        at="2026-01-15T11:40:00Z"
        who="The agent"
        onRevealedChange={onRevealedChange}
        words={{ time }}
      />,
    );
    expect(screen.getByText('You cleared the conversation at 11:40.', { exact: false })).toBeTruthy();
    expect(screen.getByText('The agent still has all of it.')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Show it again' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(onRevealedChange).toHaveBeenLastCalledWith(true);
    rerender(
      <ThreadCleared
        at="2026-01-15T11:40:00Z"
        revealed
        onRevealedChange={onRevealedChange}
        words={{ time }}
      />,
    );
    expect(screen.getByText('You cleared the conversation here, at 11:40.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hide it again' }).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Hide it again' }));
    expect(onRevealedChange).toHaveBeenLastCalledWith(false);
  });

  it('draws an earlier clearing as a quiet line', () => {
    render(<ThreadCleared at="2026-01-15T11:40:00Z" latest={false} words={{ time }} />);
    expect(screen.getByRole('separator', { name: 'Cleared at 11:40' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
