import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { StatusBanner } from './StatusBanner.tsx';
import * as stories from './StatusBanner.stories.tsx';

const NOW = Date.UTC(2026, 0, 1, 12);
const doing = [{ id: 'cart', who: 'First agent', what: 'Saves the cart', since: NOW - 65_000 }];

describe('StatusBanner', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says what goes on, and opens to who is at work and what comes next', () => {
    const onOpenChange = vi.fn();
    render(
      <StatusBanner
        headline="One agent at work"
        doing={doing}
        next={['Step 3']}
        now={NOW}
        onOpenChange={onOpenChange}
      />,
    );
    expect(screen.getByRole('region', { name: 'Going on now' }).textContent).toContain('One agent at work');
    fireEvent.click(screen.getByRole('button', { name: '1 at work' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.getByText('Saves the cart')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Next' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '1 at work' }));
  });

  it('folds when no one is left at work, and stays folded when work starts again', () => {
    const { rerender } = render(<StatusBanner headline="At work" doing={doing} now={NOW} defaultOpen />);
    expect(screen.getByRole('button', { name: 'Show less' })).toBeTruthy();
    rerender(<StatusBanner headline="Done" now={NOW} />);
    rerender(<StatusBanner headline="At work" doing={doing} now={NOW} />);
    expect(screen.getByRole('button', { name: '1 at work' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('stays as the app holds it when open is controlled', () => {
    const onOpenChange = vi.fn();
    render(
      <StatusBanner headline="At work" doing={doing} now={NOW} open={false} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: '1 at work' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Saves the cart')).toBeNull();
  });

  it('has nothing to open while no one is at work', () => {
    render(<StatusBanner headline="Waiting for you" defaultOpen />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
