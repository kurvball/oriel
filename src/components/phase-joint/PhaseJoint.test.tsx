import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { PhaseJoint } from './PhaseJoint.tsx';
import * as stories from './PhaseJoint.stories.tsx';

const time = () => '11:40';

describe('PhaseJoint', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a note named by its phase and time, with its title', () => {
    render(<PhaseJoint phase={2} title="Saved searches" at="2026-01-15T11:40:00Z" words={{ time }} />);
    const note = screen.getByRole('note', { name: 'Phase 2, at 11:40' });
    expect(note.textContent).toBe('Phase 2 Saved searches');
    expect(note.hasAttribute('data-fresh')).toBe(false);
  });

  it('says the next phase started fresh from its notes, opens them, and says when it kept nothing', () => {
    const onNotes = vi.fn();
    const { rerender } = render(<PhaseJoint phase={3} fresh onNotes={onNotes} />);
    expect(screen.getByRole('note', { name: 'Phase 3' }).getAttribute('data-fresh')).toBe('true');
    expect(screen.getByText('Started phase 3 fresh from its notes')).toBeTruthy();
    const notes = screen.getByRole('button', { name: 'See them, the notes phase 3 started from' });
    expect(notes.textContent).toBe('See them');
    fireEvent.click(notes);
    expect(onNotes).toHaveBeenCalledTimes(1);
    rerender(<PhaseJoint phase={3} fresh stopped />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('It was stopped, so it kept nothing from phase 2.')).toBeTruthy();
    rerender(<PhaseJoint phase={1} stopped />);
    expect(screen.getByText('It was stopped, so it kept nothing.')).toBeTruthy();
  });
});
