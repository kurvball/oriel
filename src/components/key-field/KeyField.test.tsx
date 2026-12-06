import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { KeyField } from './KeyField.tsx';
import * as stories from './KeyField.stories.tsx';

const described = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');

const field = () => screen.getByLabelText('Key') as HTMLInputElement;
const save = () => screen.getByRole('button', { name: 'Save the key' });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const settle = () => act(async () => {});

describe('KeyField', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('names the form by the key, and says what it is for and what it is saved as', () => {
    render(
      <KeyField
        name="Payments test key"
        part="the checkout service"
        variable="PAYMENTS_TEST_KEY"
        onSave={vi.fn()}
      />,
    );
    const form = screen.getByRole('form', { name: 'Payments test key' });
    expect(form.textContent).toContain('For the checkout service');
    expect(form.querySelector('code')?.textContent).toBe('PAYMENTS_TEST_KEY');
    expect(screen.getByRole('heading', { level: 2, name: 'Payments test key' })).toBeTruthy();
  });

  it('keeps the key out of the markup, and tells password managers to leave it', () => {
    render(<KeyField name="Payments test key" onSave={vi.fn()} />);
    type('test_123');
    expect(field().getAttribute('value')).toBe('');
    expect(field().autocomplete).toBe('off');
    expect(field().hasAttribute('name')).toBe(false);
    expect(field().getAttribute('data-1p-ignore')).toBe('');
    expect(field().getAttribute('data-lpignore')).toBe('true');
  });

  it('keeps Save out of reach until a key is there, even by Enter', async () => {
    const onSave = vi.fn();
    render(<KeyField name="Payments test key" onSave={onSave} />);
    expect(save().getAttribute('aria-disabled')).toBe('true');
    expect(described(save())).toContain('Paste the key first.');
    fireEvent.submit(screen.getByRole('form'));
    type('   ');
    fireEvent.submit(screen.getByRole('form'));
    await settle();
    expect(onSave).not.toHaveBeenCalled();
    expect(save().getAttribute('aria-disabled')).toBe('true');
  });

  it('hands over the key trimmed, then forgets it and hides the field again', async () => {
    const onSave = vi.fn();
    render(<KeyField name="Payments test key" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the key' }));
    expect(field().type).toBe('text');
    type('  test_123  ');
    expect(save().getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(save());
    await settle();
    expect(onSave).toHaveBeenCalledWith('test_123');
    expect(field().value).toBe('');
    expect(field().type).toBe('password');
    expect(screen.getByRole('button', { name: 'Show the key' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps the key when the app refuses it, says why, and moves focus back to it', async () => {
    let refuse: (why: string) => void = () => undefined;
    const onSave = vi.fn(() => new Promise<string>((resolve) => (refuse = resolve)));
    render(<KeyField name="Payments test key" onSave={onSave} />);
    type('test_123');
    fireEvent.click(save());
    await settle();
    expect(screen.getByRole('form').getAttribute('aria-busy')).toBe('true');
    expect(described(save())).toContain('Saving the key');
    fireEvent.submit(screen.getByRole('form'));
    await settle();
    expect(onSave).toHaveBeenCalledTimes(1);
    await act(async () => refuse('The key store is locked.'));
    expect(screen.getByRole('alert').textContent).toBe('The key store is locked.');
    expect(field().value).toBe('test_123');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field());
    fireEvent.click(save());
    await settle();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field().readOnly).toBe(true);
  });

  it('sets aside an answer that comes after Cancel, and keeps the key typed since', async () => {
    let answer: (why?: string) => void = () => undefined;
    const onSave = vi.fn(() => new Promise<string | undefined>((resolve) => (answer = resolve)));
    render(<KeyField name="Payments test key" onSave={onSave} onCancel={vi.fn()} />);
    type('test_123');
    fireEvent.click(save());
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('form').hasAttribute('aria-busy')).toBe(false);
    type('test_456');
    await act(async () => answer());
    expect(field().value).toBe('test_456');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says the key could not be saved when saving throws', async () => {
    render(
      <KeyField
        name="Payments test key"
        onSave={() => {
          throw new Error('store down');
        }}
      />,
    );
    type('test_123');
    fireEvent.click(save());
    await settle();
    expect(screen.getByRole('alert').textContent).toBe('The key couldn’t be saved. Try again.');
    expect(field().value).toBe('test_123');
  });

  it('refuses a key the check refuses, again on each try, and clears the refusal once the key changes', async () => {
    const onSave = vi.fn();
    const check = (key: string) => (key.startsWith('live_') ? 'Only test keys go here.' : undefined);
    render(<KeyField name="Payments test key" check={check} onSave={onSave} kept="Kept on this computer." />);
    type('live_1');
    fireEvent.submit(screen.getByRole('form'));
    const first = screen.getByRole('alert');
    expect(first.textContent).toBe('Only test keys go here.');
    expect(described(field())).toBe('Only test keys go here. Kept on this computer.');
    expect(document.activeElement).toBe(field());
    fireEvent.submit(screen.getByRole('form'));
    expect(screen.getByRole('alert')).not.toBe(first);
    type('test_1');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBeNull();
    await settle();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps Save out of reach while the app says why it cannot save', async () => {
    const onSave = vi.fn();
    render(<KeyField name="Payments test key" unavailable="The key store is locked." onSave={onSave} />);
    type('test_123');
    expect(save().getAttribute('aria-disabled')).toBe('true');
    expect(described(save())).toContain('The key store is locked.');
    fireEvent.submit(screen.getByRole('form'));
    await settle();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('forgets the key on Cancel, and leaves the label to the app’s dialog when it gives the heading an id', () => {
    const onCancel = vi.fn();
    const { rerender } = render(<KeyField name="Payments test key" onSave={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    rerender(
      <KeyField
        name="Payments test key"
        titleId="dialog-title"
        level={3}
        onSave={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show the key' }));
    type('test_123');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect(field().value).toBe('');
    expect(field().type).toBe('password');
    expect(screen.getByRole('heading', { level: 3 }).id).toBe('dialog-title');
    expect(document.querySelector('form')?.hasAttribute('aria-labelledby')).toBe(false);
  });
});
