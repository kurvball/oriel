import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { AttentionMark } from './AttentionMark.tsx';
import * as stories from './AttentionMark.stories.tsx';

describe('AttentionMark', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says its attention only when asked, and draws nothing for none', () => {
    const { container, rerender } = render(<AttentionMark attention="running" />);
    expect(container.textContent).toBe('');
    rerender(
      <AttentionMark
        attention="running"
        spoken
        words={{ attention: { needs: '', running: 'Busy', new: '' } }}
      />,
    );
    expect(screen.getByText('Busy')).toBeTruthy();
    rerender(<AttentionMark attention="none" spoken />);
    expect(container.innerHTML).toBe('');
  });
});
