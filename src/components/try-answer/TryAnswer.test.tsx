import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { TryAnswer } from './TryAnswer.tsx';
import * as stories from './TryAnswer.stories.tsx';

const described = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');

const save = () => screen.getByRole('button', { name: 'Save' });
const note = () => screen.getByRole('textbox', { name: 'What you saw' }) as HTMLTextAreaElement;
const settle = () => act(async () => {});

describe('TryAnswer', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('keeps Save out of reach until the person says whether it works, then hands over the answer and clears', async () => {
    const onAnswer = vi.fn();
    render(<TryAnswer onAnswer={onAnswer} />);
    expect(screen.getByRole('group', { name: 'Did it work?' })).toBeTruthy();
    expect(save().getAttribute('aria-disabled')).toBe('true');
    expect(described(save())).toContain('Say whether it works first.');
    const works = screen.getByRole('button', { name: 'Works' });
    fireEvent.click(works);
    expect(works.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Doesn’t work' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.change(note(), { target: { value: '  The order went through.  ' } });
    fireEvent.click(save());
    await settle();
    expect(onAnswer).toHaveBeenCalledWith({ works: true, note: 'The order went through.' });
    expect(note().value).toBe('');
    expect(works.getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps the answer when the app refuses it, says why, and moves focus to the note', async () => {
    render(<TryAnswer onAnswer={() => Promise.resolve('The stage stopped.')} />);
    fireEvent.click(screen.getByRole('button', { name: 'Doesn’t work' }));
    fireEvent.change(note(), { target: { value: 'Blank page' } });
    fireEvent.submit(note().closest('form')!);
    await settle();
    expect(screen.getByRole('alert').textContent).toBe('The stage stopped.');
    expect(note().value).toBe('Blank page');
    expect(document.activeElement).toBe(note());
    expect(described(note())).toBe('The stage stopped.');
  });

  it('holds the answer still while it saves, clears the last refusal, and takes only words as a refusal', async () => {
    let answer: (value: unknown) => void = () => undefined;
    const onAnswer = vi
      .fn()
      .mockReturnValueOnce('The stage stopped.')
      .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    render(<TryAnswer onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole('button', { name: 'Works' }));
    fireEvent.change(note(), { target: { value: 'Went through' } });
    fireEvent.click(save());
    await settle();
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(save());
    await settle();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(note().readOnly).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Doesn’t work' }));
    expect(screen.getByRole('button', { name: 'Works' }).getAttribute('aria-pressed')).toBe('true');
    await act(async () => answer({ saved: true }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(note().value).toBe('');
  });

  it('writes a time it can’t read as it came', () => {
    render(<TryAnswer onAnswer={vi.fn()} tries={[{ works: true, note: '', at: 'yesterday' }]} />);
    expect(screen.getByRole('list', { name: 'Earlier tries' }).querySelector('time')?.textContent).toBe(
      'yesterday',
    );
  });

  it('says it couldn’t save when saving throws, and holds Save while the app says why it can’t', async () => {
    const { rerender } = render(
      <TryAnswer
        onAnswer={() => {
          throw new Error('down');
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Works' }));
    fireEvent.click(save());
    await settle();
    expect(screen.getByRole('alert').textContent).toBe('Your try couldn’t be saved. Try again.');
    const onAnswer = vi.fn();
    rerender(<TryAnswer onAnswer={onAnswer} unavailable="The stage is starting." />);
    expect(described(save())).toContain('The stage is starting.');
    fireEvent.click(save());
    await settle();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('lists earlier tries: what was said, on which side, the note, when and by whom', () => {
    render(
      <TryAnswer
        onAnswer={vi.fn()}
        level={2}
        words={{ when: (at) => at.slice(11, 16) }}
        tries={[
          { works: false, note: 'No discount', mode: 'head', at: '2026-01-15T11:40:00Z', person: 'Sam' },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Earlier tries' })).toBeTruthy();
    const list = screen.getByRole('list', { name: 'Earlier tries' });
    expect(list.textContent).toBe('Doesn’t work on the head No discount 11:40 by Sam');
    expect(list.querySelector('time')?.getAttribute('datetime')).toBe('2026-01-15T11:40:00Z');
  });
});
