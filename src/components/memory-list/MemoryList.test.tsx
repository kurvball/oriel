import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { MemoryList, type MemoryNote } from './MemoryList.tsx';
import * as stories from './MemoryList.stories.tsx';

const described = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' | ');

const notes: MemoryNote[] = [
  { id: 'lesson', kind: 'taught', text: 'Taxes round per line.', from: 'Phase 1, tried' },
  { id: 'promo', kind: 'decided', text: 'Promo codes keep working.', from: 'You, at 16:39' },
  { id: 'why', kind: 'why', text: 'Most leave at the account step.', from: 'Last month’s events' },
];

function Kept({ start = notes }: { start?: MemoryNote[] }) {
  const [kept, setKept] = useState(start);
  const set = (id: string, change: Partial<MemoryNote>) =>
    setKept((before) => before.map((note) => (note.id === id ? { ...note, ...change } : note)));
  return (
    <MemoryList
      notes={kept}
      onCorrect={(id, text) => set(id, { text, state: 'corrected', when: 'at 10:12' })}
      onForget={(id) => set(id, { state: 'forgotten', when: 'at 10:20' })}
      onRestore={(id) => set(id, { state: 'kept', when: undefined })}
    />
  );
}

describe('MemoryList', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('groups the notes by kind, each with where it came from, and names each action by the note', () => {
    const { container } = render(<MemoryList notes={notes} onCorrect={vi.fn()} onForget={vi.fn()} />);
    expect(screen.getAllByRole('heading', { level: 3 }).map((each) => each.textContent)).toEqual([
      'What you decided',
      'Why',
      'What each phase taught',
    ]);
    expect(container.querySelector('[data-slot="memory-note"]')?.textContent).toBe(
      'Promo codes keep working. You, at 16:39 Correct Forget',
    );
    const correct = screen.getAllByRole('button', { name: 'Correct' });
    expect(correct).toHaveLength(3);
    expect(described(correct[0]!)).toBe('Promo codes keep working.');
    expect(container.querySelector('[data-slot="memory-note"]')?.getAttribute('data-state')).toBe('kept');
  });

  it('corrects a note in an inline field, and gives focus back to Correct', () => {
    const onEditingChange = vi.fn();
    const onCorrect = vi.fn();
    render(<MemoryList notes={notes} onCorrect={onCorrect} onEditingChange={onEditingChange} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    expect(onEditingChange).toHaveBeenLastCalledWith('promo');
    const field = screen.getByRole('textbox', { name: 'The note, in your words' });
    expect(document.activeElement).toBe(field);
    expect((field as HTMLTextAreaElement).value).toBe('Promo codes keep working.');
    fireEvent.change(field, { target: { value: '   ' } });
    const keep = screen.getByRole('button', { name: 'Keep it' });
    expect(keep.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(keep);
    expect(onCorrect).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: '  Promo codes work on every page.  ' } });
    fireEvent.click(keep);
    expect(onCorrect).toHaveBeenLastCalledWith('promo', 'Promo codes work on every page.');
    expect(onEditingChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByRole('button', { name: 'Correct' })[0]);
  });

  it('leaves a note as it was on Cancel, on Escape, or when its words don’t change', () => {
    const onCorrect = vi.fn();
    render(<MemoryList notes={notes} onCorrect={onCorrect} />);
    const correct = () => screen.getAllByRole('button', { name: 'Correct' })[1]!;
    fireEvent.click(correct());
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Something else' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(document.activeElement).toBe(correct());
    fireEvent.click(correct());
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(
      'Most leave at the account step.',
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.activeElement).toBe(correct());
    fireEvent.click(correct());
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(onCorrect).not.toHaveBeenCalled();
  });

  it('says a note was corrected, and forgets one with an Undo that gets focus', () => {
    const { container } = render(<Kept />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Promo codes work everywhere.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    const first = container.querySelector('[data-slot="memory-note"]')!;
    expect(first.getAttribute('data-state')).toBe('corrected');
    expect(within(first as HTMLElement).getByText('You corrected it at 10:12')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Forget' })[2]!);
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(document.activeElement).toBe(undo);
    expect(described(undo)).toBe('Taxes round per line.');
    expect(screen.getByText('Forgotten, as you asked at 10:20')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Correct' })).toHaveLength(2);
    fireEvent.click(undo);
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByRole('button', { name: 'Forget' })[2]);
  });

  it('moves focus once a Forget the app takes later arrives', () => {
    const { rerender } = render(<MemoryList notes={notes} onForget={vi.fn()} onRestore={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Forget' })[0]!);
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    rerender(
      <MemoryList
        notes={notes.map((note) => (note.id === 'promo' ? { ...note, state: 'forgotten' as const } : note))}
        onForget={vi.fn()}
        onRestore={vi.fn()}
      />,
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Forgotten, as you asked')).toBeTruthy();
  });

  it('opens the field an app keeps, and moves focus there when the app opens it', () => {
    const { rerender } = render(<MemoryList notes={notes} onCorrect={vi.fn()} editing="why" />);
    const field = screen.getByRole('textbox');
    expect((field as HTMLTextAreaElement).value).toBe('Most leave at the account step.');
    expect(document.activeElement).not.toBe(field);
    rerender(<MemoryList notes={notes} onCorrect={vi.fn()} editing={null} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    rerender(<MemoryList notes={notes} onCorrect={vi.fn()} editing="lesson" />);
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });

  it('keeps words that only gain spaces as they were, and says why Keep it does nothing while the field is empty', () => {
    const onCorrect = vi.fn();
    const spaced = [{ ...notes[1]!, text: 'Promo codes keep working.\n' }];
    render(<MemoryList notes={spaced} onCorrect={onCorrect} />);
    fireEvent.click(screen.getByRole('button', { name: 'Correct' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(onCorrect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Correct' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    expect(described(screen.getByRole('button', { name: 'Keep it' }))).toBe('Write the note to keep it.');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Promo codes work everywhere.' } });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ctrlKey: true });
    expect(onCorrect).toHaveBeenLastCalledWith('promo', 'Promo codes work everywhere.');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('closes on Escape from any part of the field, keeps it for the field alone, and not while composing', () => {
    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    render(<MemoryList notes={notes} onCorrect={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape', isComposing: true });
    expect(screen.getByRole('textbox')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), { key: 'Escape' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(outside).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', outside);
  });

  it('keeps what was typed in one field while another opens', () => {
    render(<MemoryList notes={notes} onCorrect={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Half a thought' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(
      'Most leave at the account step.',
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Half a thought');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Promo codes keep working.');
  });

  it('moves focus to the next note when the app takes a forgotten note away, then the one before, then the list', () => {
    const forget = (gone: string[]) => notes.filter((note) => !gone.includes(note.id));
    const { rerender } = render(<MemoryList notes={notes} onForget={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Forget' })[1]!);
    rerender(<MemoryList notes={forget(['why'])} onForget={vi.fn()} />);
    expect(described(document.activeElement!)).toBe('Taxes round per line.');
    fireEvent.click(document.activeElement!);
    rerender(<MemoryList notes={forget(['why', 'lesson'])} onForget={vi.fn()} />);
    expect(described(document.activeElement!)).toBe('Promo codes keep working.');
    fireEvent.click(document.activeElement!);
    rerender(<MemoryList notes={[]} onForget={vi.fn()} />);
    expect(document.activeElement?.textContent).toBe('Nothing kept yet');
  });

  it('moves focus on to the next note when a forgotten note has no Undo', () => {
    const { rerender } = render(<MemoryList notes={notes} onForget={vi.fn()} />);
    const forget = screen.getAllByRole('button', { name: 'Forget' })[0]!;
    fireEvent.click(forget);
    expect(document.activeElement).toBe(forget);
    rerender(
      <MemoryList
        notes={notes.map((note) => (note.id === 'promo' ? { ...note, state: 'forgotten' as const } : note))}
        onForget={vi.fn()}
      />,
    );
    expect(described(document.activeElement!)).toBe('Most leave at the account step.');
    expect(screen.getByText('Forgotten, as you asked')).toBeTruthy();
  });

  it('moves focus once, and never takes it back from elsewhere', () => {
    const { rerender } = render(
      <>
        <button type="button">Elsewhere</button>
        <MemoryList notes={notes} onCorrect={vi.fn()} onForget={vi.fn()} onRestore={vi.fn()} />
      </>,
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.focus();
    const draw = (shown: MemoryNote[]) =>
      rerender(
        <>
          <button type="button">Elsewhere</button>
          <MemoryList notes={shown} onCorrect={vi.fn()} onForget={vi.fn()} onRestore={vi.fn()} />
        </>,
      );
    draw(notes.slice(0, 1));
    draw(notes);
    expect(document.activeElement).toBe(elsewhere);
    screen.getAllByRole('button', { name: 'Forget' })[0]!.click();
    elsewhere.focus();
    draw(notes.map((note) => (note.id === 'promo' ? { ...note, state: 'forgotten' as const } : note)));
    expect(document.activeElement).toBe(elsewhere);
  });

  it('moves focus only once for each press, even when the note it went to goes away', () => {
    const { rerender } = render(<MemoryList notes={notes} onForget={vi.fn()} onRestore={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Forget' })[0]!);
    const forgotten = notes.map((note) =>
      note.id === 'promo' ? { ...note, state: 'forgotten' as const } : note,
    );
    rerender(<MemoryList notes={forgotten} onForget={vi.fn()} onRestore={vi.fn()} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo' }));
    const later = screen.getAllByRole('button', { name: 'Forget' })[1]!;
    later.focus();
    rerender(<MemoryList notes={notes.slice(0, 2)} onForget={vi.fn()} onRestore={vi.fn()} />);
    expect(document.activeElement).toBe(later);
  });

  it('asks the app to close a field whose note is forgotten', () => {
    const onEditingChange = vi.fn();
    render(
      <MemoryList notes={notes} onCorrect={vi.fn()} editing="promo" onEditingChange={onEditingChange} />,
    );
    expect(onEditingChange).not.toHaveBeenCalled();
    cleanup();
    const forgotten = notes.map((note) =>
      note.id === 'promo' ? { ...note, state: 'forgotten' as const } : note,
    );
    const { rerender } = render(
      <MemoryList notes={notes} onCorrect={vi.fn()} editing="promo" onEditingChange={onEditingChange} />,
    );
    rerender(
      <MemoryList notes={forgotten} onCorrect={vi.fn()} editing="promo" onEditingChange={onEditingChange} />,
    );
    expect(onEditingChange).toHaveBeenCalledTimes(1);
    expect(onEditingChange).toHaveBeenLastCalledWith(null);
    rerender(
      <MemoryList notes={forgotten} onCorrect={vi.fn()} editing="promo" onEditingChange={onEditingChange} />,
    );
    expect(onEditingChange).toHaveBeenCalledTimes(1);
  });

  it('closes a field whose note is forgotten, and doesn’t open it again by itself', () => {
    const { rerender } = render(<MemoryList notes={notes} onCorrect={vi.fn()} onRestore={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Correct' })[0]!);
    rerender(
      <MemoryList
        notes={notes.map((note) => (note.id === 'promo' ? { ...note, state: 'forgotten' as const } : note))}
        onCorrect={vi.fn()}
        onRestore={vi.fn()}
      />,
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    rerender(<MemoryList notes={notes} onCorrect={vi.fn()} onRestore={vi.fn()} />);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('leaves the field open while an app that keeps it hasn’t closed it, and draws a note once per id', () => {
    const onEditingChange = vi.fn();
    render(
      <MemoryList
        notes={[...notes, { ...notes[0]!, kind: 'decided', text: 'A copy' }]}
        onCorrect={vi.fn()}
        editing="promo"
        onEditingChange={onEditingChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onEditingChange).toHaveBeenLastCalledWith(null);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('shows no actions without handlers, and says when nothing is kept', () => {
    const { rerender } = render(<MemoryList notes={notes} level={4} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(3);
    rerender(<MemoryList notes={[]} />);
    expect(screen.getByText('Nothing kept yet')).toBeTruthy();
  });
});
