import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { SelectionAsk } from './SelectionAsk.tsx';
import * as stories from './SelectionAsk.stories.tsx';

describe('SelectionAsk', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('opens on a selection, quotes it, and asks about it', async () => {
    const onAsk = vi.fn();
    render(
      <SelectionAsk
        selection={{ text: 'never retries', rect: { top: 10, left: 10, width: 80, height: 16 } }}
        onAsk={onAsk}
      >
        <p>The invoice flow never retries.</p>
      </SelectionAsk>,
    );
    expect(await screen.findByText('“never retries”')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Your question about the selected words' }), {
      target: { value: 'Why not?' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(onAsk).toHaveBeenCalledWith('never retries', 'Why not?');
  });
});
