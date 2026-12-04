import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Composer } from './Composer.tsx';
import * as stories from './Composer.stories.tsx';

const type = (text: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: text } });
const press = (keys: Partial<KeyboardEventInit> = {}) =>
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Message' }), { key: 'Enter', ...keys });

describe('Composer', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('keeps Send focusable with its reason while there is nothing to send', () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} />);
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send.getAttribute('aria-disabled')).toBe('true');
    expect(send.hasAttribute('disabled')).toBe(false);
    expect(screen.getByText('Write a message first.').id).toBe(send.getAttribute('aria-describedby'));
    fireEvent.click(send);
    press();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('sends on Enter, adds a line on Shift+Enter, and clears itself', () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} />);
    type('  Fix it.  ');
    press({ shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    press();
    expect(onSend).toHaveBeenCalledWith('Fix it.');
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('');
  });

  it('queues while the agent works, sends now with Ctrl or Cmd, and stops', () => {
    const onSend = vi.fn();
    const onQueue = vi.fn();
    const onStop = vi.fn();
    render(<Composer working onSend={onSend} onQueue={onQueue} onStop={onStop} />);
    type('Then the changelog.');
    press();
    expect(onQueue).toHaveBeenCalledWith('Then the changelog.');
    type('Stop and look at this first.');
    press({ ctrlKey: true });
    expect(onSend).toHaveBeenCalledWith('Stop and look at this first.');
    type('Later.');
    press({ altKey: true });
    expect(onQueue).toHaveBeenLastCalledWith('Later.');
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledOnce();
  });

  it('lists the queue, each item removable by name', () => {
    const onUnqueue = vi.fn();
    render(<Composer working queued={['Also check the fixed coupons.']} onUnqueue={onUnqueue} />);
    expect(screen.getByRole('list', { name: '1 queued' })).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove “Also check the fixed coupons.” from the queue' }),
    );
    expect(onUnqueue).toHaveBeenCalledWith(0);
  });

  it('draws your own editor once, with no label of its own', () => {
    render(<Composer editor={<div data-testid="mine" />} onSend={() => {}} />);
    expect(screen.getAllByTestId('mine')).toHaveLength(1);
    expect(screen.queryByText('Message')).toBeNull();
  });
});
