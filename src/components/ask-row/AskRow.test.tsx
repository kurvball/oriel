import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NOW, PERMISSION, QUESTION } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { AskRow, firstSentence } from './AskRow.tsx';
import * as stories from './AskRow.stories.tsx';

describe('AskRow', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('shows the first sentence and how long it has waited, and opens the card', () => {
    const onOpen = vi.fn();
    render(<AskRow ask={PERMISSION} run="Clean up" now={NOW} onOpen={onOpen} onAnswer={vi.fn()} />);
    fireEvent.click(
      screen.getByRole('button', {
        name: "Open Claude's ask: I want to remove the old build folders before the push.",
      }),
    );
    expect(onOpen).toHaveBeenCalledWith('permission');
    expect(screen.getByText('6m 0s')).toBeTruthy();
  });

  it('offers the pick from the row only when there is no risk or command to read first', () => {
    const onAnswer = vi.fn();
    const { rerender } = render(<AskRow ask={PERMISSION} now={NOW} onAnswer={onAnswer} />);
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull();
    rerender(<AskRow ask={QUESTION} now={NOW} onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole('button', { name: QUESTION.choices[0]!.label }));
    expect(onAnswer).toHaveBeenCalledWith({ choice: QUESTION.choices[0]!.id });
  });

  it('says an ask was withdrawn, not answered', () => {
    render(<AskRow ask={{ ...PERMISSION, state: 'withdrawn' }} />);
    expect(screen.getByText('Withdrawn')).toBeTruthy();
    expect(screen.queryByText(/Answered/)).toBeNull();
  });

  it('ends the first sentence at a real end, not at an abbreviation', () => {
    expect(firstSentence('Use a flag, e.g. --force. Then push.')).toBe('Use a flag, e.g. --force.');
    expect(firstSentence('Ask Dr. Lee first. Then merge.')).toBe('Ask Dr. Lee first.');
    expect(firstSentence('Version 1.5 is out. More soon.')).toBe('Version 1.5 is out.');
    expect(firstSentence('No end here')).toBe('No end here');
    expect(firstSentence('Done! Next.')).toBe('Done!');
  });
});
