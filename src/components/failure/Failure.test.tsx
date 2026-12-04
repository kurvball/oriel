import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Failure } from './Failure.tsx';
import * as stories from './Failure.stories.tsx';

describe('Failure', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says whether trying again helps, and offers it only when it does', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <Failure kind="transient" reason="The connection dropped." onRetry={onRetry} />,
    );
    expect(screen.getByText('Trying again may work.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(<Failure kind="deterministic" reason="The file is gone." onRetry={onRetry} />);
    expect(screen.getByText("Trying again won't help until something changes.")).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});
