import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NOW, PERMISSION } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { AskRow } from './AskRow.tsx';
import * as stories from './AskRow.stories.tsx';

describe('AskRow', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('shows the first sentence, how long it has waited, and one button: the pick', () => {
    const onOpen = vi.fn();
    const onAnswer = vi.fn();
    render(<AskRow ask={PERMISSION} run="Clean up" now={NOW} onOpen={onOpen} onAnswer={onAnswer} />);
    fireEvent.click(
      screen.getByRole('button', {
        name: "Open Claude's ask: I want to remove the old build folders before the push.",
      }),
    );
    expect(onOpen).toHaveBeenCalledWith('permission');
    expect(screen.getByText('6m 0s')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));
    expect(onAnswer).toHaveBeenCalledWith({ choice: 'allow' });
  });
});
