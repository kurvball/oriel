import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { SelectionAsk } from './SelectionAsk.tsx';
import * as stories from './SelectionAsk.stories.tsx';

describe('SelectionAsk', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('opens on a selection, quotes it, and asks about it', async () => {
    const onAsk = vi.fn();
    render(
      <SelectionAsk
        selection={{ text: 'never retries', rect: { top: 10, left: 10, width: 80, height: 16 } }}
        onAsk={onAsk}
      >
        <p>The invoice flow never retries.</p>
      </SelectionAsk>,
    );
    expect(await screen.findByText('“never retries”')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Your question about the selected words' }), {
      target: { value: 'Why not?' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(onAsk).toHaveBeenCalledWith('never retries', 'Why not?');
  });

  describe('with the person selecting', () => {
    const measure = Range.prototype.getBoundingClientRect;
    afterEach(() => {
      Range.prototype.getBoundingClientRect = measure;
    });

    it('opens once the pointer lets go, holds the selection while the person types, and closes after asking', async () => {
      Range.prototype.getBoundingClientRect = () => DOMRect.fromRect({ x: 1, y: 2, width: 30, height: 10 });
      const onAsk = vi.fn();
      const onClose = vi.fn();
      render(
        <SelectionAsk onAsk={onAsk} onClose={onClose}>
          <p>The invoice flow never retries.</p>
        </SelectionAsk>,
      );
      const paragraph = screen.getByText('The invoice flow never retries.');
      act(() => {
        fireEvent.pointerDown(paragraph);
        const range = document.createRange();
        range.setStart(paragraph.firstChild!, 17);
        range.setEnd(paragraph.firstChild!, 31);
        getSelection()!.removeAllRanges();
        getSelection()!.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
      });
      expect(screen.queryByText('“never retries.”')).toBeNull();
      act(() => {
        fireEvent.pointerUp(paragraph);
      });
      expect(await screen.findByText('“never retries.”')).toBeTruthy();
      expect(screen.getByRole('status').textContent).toMatch(/ask about the selected words/);
      const field = screen.getByRole('textbox', { name: 'Your question about the selected words' });
      act(() => {
        field.focus();
        getSelection()!.removeAllRanges();
        document.dispatchEvent(new Event('selectionchange'));
      });
      expect(screen.getByText('“never retries.”')).toBeTruthy();
      const send = screen.getByRole('button', { name: 'Ask' });
      expect(send.getAttribute('aria-disabled')).toBe('true');
      expect(screen.getByText('Write your question first.')).toBeTruthy();
      fireEvent.change(field, { target: { value: 'Why?' } });
      fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
      expect(onAsk).toHaveBeenCalledWith('never retries.', 'Why?');
      expect(onClose).toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByText('“never retries.”')).toBeNull());
    });

    it('tells a held selection to close on Escape', async () => {
      const onClose = vi.fn();
      render(
        <SelectionAsk
          selection={{ text: 'never retries', rect: { top: 10, left: 10, width: 80, height: 16 } }}
          onAsk={vi.fn()}
          onClose={onClose}
        >
          <p>The invoice flow never retries.</p>
        </SelectionAsk>,
      );
      const field = await screen.findByRole('textbox', { name: 'Your question about the selected words' });
      fireEvent.keyDown(field, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });
  });
});
