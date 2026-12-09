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

  it('draws a kind of work as its shape, even with no attention, and says the kind before the attention', () => {
    const { container, rerender } = render(<AttentionMark attention="none" kind="fix" />);
    const mark = container.querySelector('[data-slot="attention-mark"]');
    expect(mark?.getAttribute('data-kind')).toBe('fix');
    expect(mark?.querySelector('[data-slot="attention-mark-shape"] svg')).toBeTruthy();
    expect(mark?.querySelector('[data-slot="attention-mark-dot"]')).toBeNull();
    expect(container.textContent).toBe('');
    rerender(<AttentionMark attention="needs" kind="spike" spoken />);
    expect(screen.getByText('A spike. Needs you')).toBeTruthy();
    rerender(
      <AttentionMark
        attention="none"
        kind="fix"
        spoken
        words={{ kinds: { fix: 'Patch', spike: 'Probe' } }}
      />,
    );
    expect(screen.getByText('Patch')).toBeTruthy();
  });
});
