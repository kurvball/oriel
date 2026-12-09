import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { WorkLink } from './WorkLink.tsx';
import * as stories from './WorkLink.stories.tsx';

describe('WorkLink', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says what it shows first, then what it needs and its full title, and opens', () => {
    const onOpen = vi.fn();
    render(
      <WorkLink
        name="Saved carts"
        title="Saved carts across devices"
        attention="needs"
        line="Approve step 2’s plan"
        onOpen={onOpen}
      />,
    );
    const open = screen.getByRole('button', {
      name: 'Saved carts: Approve step 2’s plan. Needs you. Saved carts across devices',
    });
    fireEvent.click(open);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('says why it stands where it does when there is no line', () => {
    render(<WorkLink name="Search filters" attention="running" reason="Two agents build step 3" />);
    expect(
      screen.getByRole('button', { name: 'Search filters. At work. Two agents build step 3' }),
    ).toBeTruthy();
  });

  it('marks another kind of work with its shape and says the kind after the name', () => {
    const { container } = render(
      <WorkLink name="Coupon rounding" kind="fix" attention="running" reason="One agent fixes it" />,
    );
    expect(
      screen.getByRole('button', { name: 'Coupon rounding. A quick fix. At work. One agent fixes it' }),
    ).toBeTruthy();
    expect(container.querySelector('[data-slot="work-link"]')?.getAttribute('data-kind')).toBe('fix');
    expect(container.querySelector('[data-slot="attention-mark-shape"]')).toBeTruthy();
  });

  it('says a finished one is done, then its title', () => {
    render(<WorkLink name="Receipts" title="Order emails" finished />);
    expect(screen.getByRole('button', { name: 'Receipts. Done. Order emails' })).toBeTruthy();
  });

  it('marks the current one and does nothing when it is chosen again', () => {
    const onOpen = vi.fn();
    render(<WorkLink name="Receipt emails" current onOpen={onOpen} />);
    const open = screen.getByRole('button', { name: 'Receipt emails' });
    expect(open.getAttribute('aria-current')).toBe('page');
    fireEvent.click(open);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('names its menu after the work', () => {
    render(
      <WorkLink
        name="Saved carts"
        title="Saved carts across devices"
        actions={[{ id: 'pin', label: 'Pin to the top', onSelect: () => {} }]}
      />,
    );
    expect(screen.getByRole('button', { name: 'More for Saved carts across devices' })).toBeTruthy();
  });
});
