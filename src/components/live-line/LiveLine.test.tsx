import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { LiveLine } from './LiveLine.tsx';
import * as stories from './LiveLine.stories.tsx';

const NOW = Date.parse('2026-01-15T12:00:00Z');

describe('LiveLine', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says what it is doing, for how long, in a status and a timer', async () => {
    render(<LiveLine activity="Reading the sources" started={NOW - 63_000} now={NOW} />);
    await screen.findByText('Reading the sources', {}, { timeout: 5000 });
    expect(screen.getByRole('status').textContent).toBe('Reading the sources');
    expect(screen.getByRole('timer', { name: '1m 3s so far' }).textContent).toBe('1m 3s');
  });

  it('says it waits, in its own words, and stops when asked', async () => {
    const onStop = vi.fn();
    render(
      <LiveLine state="waiting" onStop={onStop} words={{ waiting: 'Needs your answer', stop: 'Halt' }} />,
    );
    await screen.findByText('Needs your answer', {}, { timeout: 5000 });
    expect(screen.getByRole('status').textContent).toBe('Needs your answer');
    fireEvent.click(screen.getByRole('button', { name: 'Halt' }));
    expect(onStop).toHaveBeenCalledOnce();
    expect(screen.queryByRole('timer')).toBeNull();
  });
});
