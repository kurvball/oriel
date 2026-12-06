import { fireEvent, render, screen } from '@testing-library/react';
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

  it('keeps Save out of reach until a key is there, and hands over the key trimmed, then forgets it', () => {
    const onSave = vi.fn();
    render(<KeyField name="Payments test key" onSave={onSave} />);
    expect(save().getAttribute('aria-disabled')).toBe('true');
    expect(described(save())).toContain('Paste the key first.');
    fireEvent.click(save());
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.change(field(), { target: { value: '  test_123  ' } });
    expect(save().getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(save());
    expect(onSave).toHaveBeenCalledWith('test_123');
    expect(field().value).toBe('');
  });

  it('hides the key until Show is pressed', () => {
    render(<KeyField name="Payments test key" onSave={vi.fn()} />);
    expect(field().type).toBe('password');
    expect(field().autocomplete).toBe('off');
    const show = screen.getByRole('button', { name: 'Show the key' });
    expect(show.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(show);
    expect(field().type).toBe('text');
    expect(show.getAttribute('aria-pressed')).toBe('true');
  });

  it('refuses a key the check refuses, says why, and clears it once the key changes', () => {
    const onSave = vi.fn();
    const check = (key: string) => (key.startsWith('live_') ? 'Only test keys go here.' : undefined);
    render(<KeyField name="Payments test key" check={check} onSave={onSave} />);
    fireEvent.change(field(), { target: { value: 'live_1' } });
    fireEvent.submit(screen.getByRole('form'));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Only test keys go here.');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(described(field())).toBe('Only test keys go here.');
    fireEvent.change(field(), { target: { value: 'test_1' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBeNull();
  });

  it('says why the app refused it, and what keeps it', () => {
    render(
      <KeyField
        name="Payments test key"
        refused="The key store is locked."
        kept="Kept in this computer’s key store."
        onSave={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert').textContent).toBe('The key store is locked.');
    expect(described(field())).toBe('The key store is locked. Kept in this computer’s key store.');
  });

  it('offers Cancel only when it can cancel, and labels the form by an id the app gives', () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect(screen.getByRole('heading', { level: 3 }).id).toBe('dialog-title');
    expect(screen.getByRole('form').getAttribute('aria-labelledby')).toBe('dialog-title');
  });
});
