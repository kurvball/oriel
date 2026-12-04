import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Quote } from './Quote.tsx';
import * as stories from './Quote.stories.tsx';

describe('Quote', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('opens the run it came from', () => {
    const onOpenRun = vi.fn();
    render(
      <Quote source="The invoice run" run="invoice" onOpenRun={onOpenRun}>
        Never retries.
      </Quote>,
    );
    fireEvent.click(screen.getByRole('button', { name: '— The invoice run' }));
    expect(onOpenRun).toHaveBeenCalledWith('invoice');
  });
});
