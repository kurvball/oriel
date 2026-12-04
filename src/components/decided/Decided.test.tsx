import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PERMISSION } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Decided } from './Decided.tsx';
import * as stories from './Decided.stories.tsx';

describe('Decided', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says approved or declined from the choice, who answered, and offers Change', () => {
    const onChange = vi.fn();
    const at = '2026-01-15T11:59:00Z';
    const { rerender } = render(
      <Decided
        ask={{ ...PERMISSION, state: 'answered', answer: { choice: 'deny', by: 'Robin', at } }}
        onChange={onChange}
      />,
    );
    expect(screen.getByText('Declined')).toBeTruthy();
    expect(screen.getByText('by Robin')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(onChange).toHaveBeenCalledWith('permission');
    rerender(<Decided ask={{ ...PERMISSION, state: 'withdrawn' }} onChange={onChange} />);
    expect(screen.getByText('Withdrawn')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('describes Change by the ask it changes, and never calls an open ask answered', () => {
    const at = '2026-01-15T11:59:00Z';
    const { rerender } = render(
      <Decided
        ask={{ ...PERMISSION, state: 'answered', answer: { choice: 'allow', by: 'Robin', at } }}
        onChange={vi.fn()}
      />,
    );
    const change = screen.getByRole('button', { name: 'Change' });
    expect(document.getElementById(change.getAttribute('aria-describedby')!)?.textContent).toBe(
      PERMISSION.says,
    );
    rerender(<Decided ask={PERMISSION} />);
    expect(screen.getByText('Not decided yet')).toBeTruthy();
    expect(screen.queryByText('Answered')).toBeNull();
  });
});
