import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NOW, PERMISSION, QUESTION } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Ask } from './Ask.tsx';
import * as stories from './Ask.stories.tsx';

describe('Ask', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('names the asker, says what waiting costs, shows the risk and command, and puts the pick first', () => {
    const onAnswer = vi.fn();
    render(<Ask ask={PERMISSION} now={NOW} onAnswer={onAnswer} />);
    expect(screen.getByRole('article', { name: 'Claude' })).toBeTruthy();
    expect(screen.getByText('Blocked')).toBeTruthy();
    expect(screen.getByText('Removes three folders for good.')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'The exact command' }).textContent).toBe(
      'rm -rf dist build .cache',
    );
    const [first] = screen.getAllByRole('button', { name: /Allow|Deny/ });
    expect(first?.textContent).toBe('Allow');
    fireEvent.click(first!);
    expect(onAnswer).toHaveBeenCalledWith({ choice: 'allow' });
    expect(document.activeElement).toBe(document.body);
  });

  it('takes an answer in words, and keeps Send focusable with its reason until there is one', () => {
    const onAnswer = vi.fn();
    render(<Ask ask={QUESTION} now={NOW} onAnswer={onAnswer} />);
    const other = screen.getByRole('button', { name: 'Something else' });
    expect(other.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(other);
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(send);
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Your answer, in your words' }), {
      target: { value: 'Both.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onAnswer).toHaveBeenCalledWith({ text: 'Both.' });
  });

  it('says how it was answered, or that it was withdrawn, with no buttons left', () => {
    const { rerender } = render(
      <Ask
        ask={{
          ...QUESTION,
          state: 'answered',
          answer: { choice: '2', by: 'Robin', at: '2026-01-15T11:59:00Z' },
        }}
      />,
    );
    expect(screen.getByText('Robin answered: After payment')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<Ask ask={{ ...PERMISSION, state: 'withdrawn' }} />);
    expect(screen.getByText('This was withdrawn: nothing waits on it now.')).toBeTruthy();
  });
});
