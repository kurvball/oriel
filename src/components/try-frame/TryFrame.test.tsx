import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { TryFrame } from './TryFrame.tsx';
import * as stories from './TryFrame.stories.tsx';

describe('TryFrame', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('names the frame by what is tried, and switches between base and head', () => {
    const onModeChange = vi.fn();
    render(
      <TryFrame name="A guest checks out" mode="head" onModeChange={onModeChange}>
        <p>The page</p>
      </TryFrame>,
    );
    const frame = screen.getByRole('region', { name: 'A guest checks out' });
    expect(frame.getAttribute('data-mode')).toBe('head');
    expect(screen.getByRole('group', { name: 'Show' })).toBeTruthy();
    expect((screen.getByRole('radio', { name: 'Head' }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'Base' }));
    expect(onModeChange).toHaveBeenCalledWith('base');
    expect(frame.textContent).toContain('The page');
  });

  it('keeps a mode it can’t show out of reach, and says why', () => {
    const onModeChange = vi.fn();
    render(
      <TryFrame
        name="A guest checks out"
        mode="head"
        modes={['base', 'head', 'diff']}
        onModeChange={onModeChange}
        unavailable={{ base: 'Not on the base: this scenario is new.' }}
      />,
    );
    const base = screen.getByRole('radio', { name: 'Base' }) as HTMLInputElement;
    expect(base.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(base);
    expect(onModeChange).not.toHaveBeenCalled();
    expect(document.getElementById(base.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Not on the base: this scenario is new.',
    );
    expect(screen.getByRole('radio', { name: 'What changed' })).toBeTruthy();
  });

  it('moves back, forward and reloads, each out of reach when it can’t', () => {
    const onBack = vi.fn();
    const onForward = vi.fn();
    const onReload = vi.fn();
    const { rerender } = render(
      <TryFrame
        name="A guest checks out"
        mode="head"
        onBack={onBack}
        onForward={onForward}
        onReload={onReload}
        canGoForward={false}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    const forward = screen.getByRole('button', { name: 'Forward' });
    expect(forward.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(forward);
    expect(onForward).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onReload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe('');
    rerender(<TryFrame name="A guest checks out" mode="head" onReload={onReload} loading />);
    expect(screen.getByRole('button', { name: 'Reload' }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(document.querySelector('[data-slot="try-frame-view"]')?.getAttribute('aria-busy')).toBe('true');
  });

  it('labels the address by what kind of thing is tried, and shows the app’s tools', () => {
    render(
      <TryFrame
        name="A guest’s order"
        kind="call"
        mode="base"
        modes={['base']}
        address="POST /orders"
        tools={<button type="button">Inbox</button>}
      />,
    );
    expect(screen.queryByRole('group', { name: 'Show' })).toBeNull();
    const address = document.querySelector('[data-slot="try-frame-address"]')!;
    expect(address.textContent).toBe('Request POST /orders');
    expect(screen.getByRole('region').getAttribute('data-kind')).toBe('call');
    expect(screen.getByRole('button', { name: 'Inbox' })).toBeTruthy();
  });

  it('keeps the current mode reachable when it can’t be shown, and offers no choice it can’t act on', () => {
    const { rerender } = render(
      <TryFrame
        name="A guest checks out"
        mode="head"
        onModeChange={vi.fn()}
        unavailable={{ head: 'Gone from the head.' }}
      />,
    );
    const head = screen.getByRole('radio', { name: 'Head' }) as HTMLInputElement;
    expect(head.checked).toBe(true);
    expect(head.disabled).toBe(false);
    expect(head.getAttribute('aria-disabled')).toBe('true');
    rerender(<TryFrame name="A guest checks out" mode="head" />);
    expect(screen.queryByRole('radio')).toBeNull();
  });
});
