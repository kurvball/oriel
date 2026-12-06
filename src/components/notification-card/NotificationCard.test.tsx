import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { NotificationCard } from './NotificationCard.tsx';
import * as stories from './NotificationCard.stories.tsx';

const described = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');

const card = { app: 'Agent desk', title: 'Saved carts', text: 'Approve step 2’s plan' };

describe('NotificationCard', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('reads as the computer shows it, names its button by what it shows, and follows its link when pressed', () => {
    const onFollow = vi.fn();
    render(
      <NotificationCard
        {...card}
        waits="Step 3 waits on it"
        time="9:03"
        at="2026-01-15T09:03:00Z"
        onFollow={onFollow}
      />,
    );
    const main = screen.getByRole('button', { name: 'Saved carts Approve step 2’s plan' });
    expect(described(main)).toBe('Agent desk 9:03 Step 3 waits on it');
    expect(main.textContent).toBe('Saved carts Approve step 2’s plan');
    expect(document.querySelector('time')?.getAttribute('datetime')).toBe('2026-01-15T09:03:00Z');
    expect(document.querySelector('[data-slot="notification-card-mark"]')?.textContent).toBe('A');
    fireEvent.click(main);
    expect(onFollow).toHaveBeenCalledTimes(1);
  });

  it('stays in place and says why when it can’t be followed', () => {
    const onFollow = vi.fn();
    render(<NotificationCard {...card} onFollow={onFollow} unavailable="This work was closed." />);
    const main = screen.getByRole('button', { name: /Saved carts/ });
    expect(main.getAttribute('aria-disabled')).toBe('true');
    expect(described(main)).toBe('Agent desk This work was closed.');
    expect(screen.getByText('This work was closed.')).toBeTruthy();
    fireEvent.click(main);
    expect(onFollow).not.toHaveBeenCalled();
  });

  it('marks the app with its first character, writes a time without at as text, and takes an empty reason as none', () => {
    const onFollow = vi.fn();
    const { container } = render(
      <NotificationCard {...card} app="🛒 Carts" time="2 min ago" onFollow={onFollow} unavailable="" />,
    );
    expect(container.querySelector('[data-slot="notification-card-mark"]')?.textContent).toBe('🛒');
    expect(container.querySelector('time')).toBeNull();
    expect(container.querySelector('[data-slot="notification-card-time"]')?.textContent).toBe('2 min ago');
    const main = screen.getByRole('button', { name: /Saved carts/ });
    expect(main.hasAttribute('aria-disabled')).toBe(false);
    fireEvent.click(main);
    expect(onFollow).toHaveBeenCalledTimes(1);
  });

  it('is no button with nothing to follow, and dismisses itself by name', () => {
    const onDismiss = vi.fn();
    const { container } = render(
      <NotificationCard {...card} icon={<svg aria-hidden="true" />} onDismiss={onDismiss} />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(container.querySelector('[data-slot="notification-card-go"]')).toBeNull();
    expect(container.querySelector('[data-slot="notification-card-mark"] svg')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Saved carts' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
