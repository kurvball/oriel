import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Composer, matchCommands } from './Composer.tsx';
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

  const commands = [
    { name: 'review', does: 'Review the changes so far', group: 'Work' },
    { name: 'test', does: 'Run the tests and report what fails', group: 'Work' },
    { name: 'rename', does: 'Give this session a new name', group: 'Session' },
  ];

  it('lists the commands a slash matches, moves through them, and picks one with Enter', () => {
    const onSend = vi.fn();
    render(<Composer commands={commands} onSend={onSend} />);
    type('/re');
    const field = screen.getByRole('textbox', { name: 'Message' });
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      '/reviewReview the changes so far',
      '/testRun the tests and report what fails',
      '/renameGive this session a new name',
    ]);
    expect(field.getAttribute('aria-activedescendant')).toBe(options[0]!.id);
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.getAttribute('aria-activedescendant')).toBe(options[2]!.id);
    press();
    expect(onSend).not.toHaveBeenCalled();
    expect((field as HTMLTextAreaElement).value).toBe('/rename ');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('says when no command matches, and closes the list on Escape', () => {
    render(<Composer commands={commands} />);
    type('/deploy');
    expect(screen.getByRole('status').textContent).toBe('No command matches');
    type('/te');
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.getByRole('listbox', { name: 'Commands' })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Message' }), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    type('/tes');
    expect(screen.getByRole('listbox', { name: 'Commands' })).toBeTruthy();
    fireEvent.blur(screen.getByRole('textbox', { name: 'Message' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('picks with Tab or a click, wraps with the arrows, and lets Shift+Tab move on', () => {
    render(<Composer commands={commands} />);
    const field = screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;
    type('/re');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(field.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0]!.id);
    expect(fireEvent.keyDown(field, { key: 'Tab', shiftKey: true })).toBe(true);
    fireEvent.keyDown(field, { key: 'Tab' });
    expect(field.value).toBe('/review ');
    type('/te');
    fireEvent.mouseDown(screen.getByRole('option', { name: '/testRun the tests and report what fails' }));
    expect(field.value).toBe('/test ');
  });

  it('starts at the first command again once the text changes', () => {
    render(<Composer commands={commands} />);
    const field = screen.getByRole('textbox', { name: 'Message' });
    type('/re');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    type('/rev');
    type('/re');
    expect(field.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0]!.id);
  });

  it('puts commands that start with the query first, then those that hold it, in their groups', () => {
    expect(matchCommands(commands, 'na').map((command) => command.name)).toEqual(['rename']);
    expect(matchCommands(commands, 'r').map((command) => command.name)).toEqual(['review', 'test', 'rename']);
  });

  it('says what a message replies to, and lets the person drop it', () => {
    const onUnreply = vi.fn();
    render(<Composer reply="The second agent's question" onUnreply={onUnreply} />);
    expect(document.querySelector('[data-slot="composer-reply-text"]')?.textContent).toBe(
      "Replying to: The second agent's question",
    );
    fireEvent.click(screen.getByRole('button', { name: 'Don’t reply to this' }));
    expect(onUnreply).toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Message' }));
  });

  it('opens the + menu and runs what the person picks', () => {
    const onSelect = vi.fn();
    render(<Composer add={[{ id: 'files', label: 'Add files', onSelect }]} />);
    const plus = screen.getByRole('button', { name: 'Add files and more' });
    expect(plus.getAttribute('popovertarget')).toBe(document.querySelector('[popover]')?.id);
    fireEvent.click(plus);
    fireEvent.click(screen.getByRole('button', { name: 'Add files', hidden: true }));
    expect(onSelect).toHaveBeenCalled();
  });
});
