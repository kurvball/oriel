import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { TryList } from './TryList.tsx';
import * as stories from './TryList.stories.tsx';

describe('TryList', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('numbers the tries, names each with its verdict and what was said, and marks the one shown', () => {
    const onPick = vi.fn();
    render(
      <TryList
        current="page"
        onPick={onPick}
        tries={[
          { id: 'guest', name: 'A guest checks out', verdict: 'said', works: true },
          { id: 'page', name: 'The one-page checkout', works: false },
          { id: 'promo', name: 'A promo code', verdict: 'fails' },
        ]}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Tries' })).toBeTruthy();
    const first = screen.getByRole('button', { name: '1. A guest checks out. Changed, and said so. Works' });
    expect(first.textContent).toBe('1');
    expect(first.getAttribute('data-said')).toBe('works');
    const second = screen.getByRole('button', { name: '2. The one-page checkout. Doesn’t work' });
    expect(second.getAttribute('aria-current')).toBe('step');
    expect(first.hasAttribute('aria-current')).toBe(false);
    expect(
      screen.getByRole('button', { name: '3. A promo code. Fails on the head. Not tried yet' }),
    ).toBeTruthy();
    fireEvent.click(first);
    expect(onPick).toHaveBeenCalledWith('guest');
  });
});
