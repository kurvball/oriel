import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ago, NOW, STEPS } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Steps } from './Steps.tsx';
import * as stories from './Steps.stories.tsx';

describe('Steps', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('folds a settled turn into one line, and opens each step that has output', () => {
    render(<Steps steps={STEPS} started={ago(63)} ended={ago(0)} now={NOW} />);
    const fold = screen.getByRole('button', { name: 'Worked for 1m 3s · 6 steps' });
    expect(fold.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(fold);
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    const step = screen.getByRole('button', { name: 'Ran the basket tests Done 14s' });
    fireEvent.click(step);
    expect(step.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('1 failed: a 10% coupon takes 10 off, not 10%')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('shows one busy line at the quiet depth, with Stop, and one settled line after', async () => {
    const onStop = vi.fn();
    const { rerender } = render(
      <Steps
        steps={STEPS}
        depth="quiet"
        working
        activity="Checking your sources…"
        now={NOW}
        onStop={onStop}
      />,
    );
    await screen.findByText('Checking your sources…', {}, { timeout: 5000 });
    expect(screen.queryByRole('listitem')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledOnce();
    rerender(<Steps steps={STEPS} depth="quiet" started={ago(63)} ended={ago(0)} now={NOW} />);
    expect(screen.getByText('Worked for 1m 3s · 6 steps')).toBeTruthy();
  });
});
