import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NOW, RUNS } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { RunRow } from './RunRow.tsx';
import * as stories from './RunRow.stories.tsx';

describe('RunRow', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says what waiting on it costs, when it waits, and selects by id', () => {
    const onSelect = vi.fn();
    render(<RunRow run={RUNS[0]!} waiting="blocked" subAgents={2} selected now={NOW} onSelect={onSelect} />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-current')).toBe('true');
    expect(button.textContent).toContain('Blocked');
    expect(button.textContent).toContain('2 sub-agents');
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith('checkout');
  });
});
