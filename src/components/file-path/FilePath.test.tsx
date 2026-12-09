import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { FilePath } from './FilePath.tsx';
import * as stories from './FilePath.stories.tsx';

describe('FilePath', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('opens each folder above the file, the root included, and marks the file as where you are', () => {
    const onFolder = vi.fn();
    render(<FilePath path="apps/web/total.ts" root="shop" onFolder={onFolder} />);
    fireEvent.click(screen.getByRole('button', { name: 'web' }));
    expect(onFolder).toHaveBeenLastCalledWith('apps/web');
    fireEvent.click(screen.getByRole('button', { name: 'shop' }));
    expect(onFolder).toHaveBeenLastCalledWith('');
    expect(screen.getByText('total.ts').getAttribute('aria-current')).toBe('location');
    expect(screen.getByRole('navigation', { name: 'Where this file sits' })).toBeTruthy();
  });
});
