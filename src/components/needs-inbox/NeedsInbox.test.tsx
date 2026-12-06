import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { NeedsInbox, type InboxNeed } from './NeedsInbox.tsx';
import * as stories from './NeedsInbox.stories.tsx';

const described = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' | ');

const needs: InboxNeed[] = [
  {
    id: 'late',
    ask: 'Check the pick',
    weight: 'ahead',
    session: 'Product page',
    since: '2026-01-15T09:30:00Z',
  },
  {
    id: 'plan',
    ask: 'OK the plan',
    weight: 'held',
    session: 'Checkout',
    project: 'Shop',
    why: 'Its plan is written',
    cost: 'Phase 2 waits on it',
    since: '2026-01-15T09:12:00Z',
    waited: 'since 9:12',
    goes: 'Open',
  },
  { id: 'undated', ask: 'Name the list', weight: 'held', session: 'Saved lists' },
  {
    id: 'try',
    ask: 'Try phase 1',
    weight: 'held',
    session: 'Search',
    since: Date.parse('2026-01-15T07:55:00Z'),
  },
  { id: 'fix', ask: 'Answer Member 2', weight: 'stopped', session: 'Fix', since: '2026-01-15T10:00:00Z' },
];

describe('NeedsInbox', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('groups what blocks the most first, and puts what waited longest first in each group', () => {
    render(<NeedsInbox needs={needs} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('5 sessions need you');
    expect(screen.getAllByRole('heading', { level: 3 }).map((each) => each.textContent)).toEqual([
      'Nothing moves until you answer',
      'Held until you answer',
      'Goes ahead unless you say',
    ]);
    const held = screen.getByRole('region', { name: 'Held until you answer' });
    expect(
      within(held)
        .getAllByRole('listitem')
        .map((each) => each.querySelector('[data-slot="needs-inbox-ask"]')?.textContent),
    ).toEqual(['Try phase 1', 'OK the plan', 'Name the list']);
  });

  it('names each row by its ask, describes it by the session, the wait, why and the cost, and follows it', () => {
    const onFollow = vi.fn();
    render(<NeedsInbox needs={needs} onFollow={onFollow} />);
    const row = screen.getByRole('button', { name: 'OK the plan' });
    expect(described(row)).toBe(
      'Checkout · Shop | Waiting since 9:12 | Its plan is written | Phase 2 waits on it | Open',
    );
    expect(row.parentElement?.querySelector('time')?.getAttribute('dateTime')).toBe('2026-01-15T09:12:00Z');
    fireEvent.click(row);
    expect(onFollow).toHaveBeenLastCalledWith('plan');
    const item = row.closest('li');
    expect(item?.getAttribute('data-weight')).toBe('held');
    expect(item?.hasAttribute('data-follows')).toBe(true);
    expect(item?.hasAttribute('data-unavailable')).toBe(false);
    expect(item?.textContent).toBe(
      'OK the plan Waiting since 9:12 Its plan is written · Phase 2 waits on it Checkout · Shop Open',
    );
    expect(described(screen.getByRole('button', { name: 'Check the pick' }))).toBe('Product page');
  });

  it('says why a row is out of reach, and doesn’t follow it', () => {
    const { container } = render(
      <NeedsInbox needs={[{ ...needs[1]!, unavailable: 'It runs on another computer.' }]} />,
    );
    const item = container.querySelector('[data-slot="needs-inbox-item"]');
    expect(screen.queryByRole('button')).toBeNull();
    expect(item?.hasAttribute('data-follows')).toBe(false);
    expect(item?.hasAttribute('data-unavailable')).toBe(true);
    expect(screen.getByText('It runs on another computer.')).toBeTruthy();
  });

  it('keeps a row out of reach in place, as a button that says why', () => {
    const onFollow = vi.fn();
    render(
      <NeedsInbox
        needs={[{ ...needs[1]!, unavailable: 'It runs on another computer.' }]}
        onFollow={onFollow}
      />,
    );
    const row = screen.getByRole('button', { name: 'OK the plan' });
    expect(row.getAttribute('aria-disabled')).toBe('true');
    expect(described(row)).toBe(
      'Checkout · Shop | Waiting since 9:12 | Its plan is written | Phase 2 waits on it | It runs on another computer.',
    );
    fireEvent.click(row);
    expect(onFollow).not.toHaveBeenCalled();
    expect(screen.queryByText('Open')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('1 session needs you');
  });

  it('dates each wait it can, and leaves out what it can’t', () => {
    const { container } = render(
      <NeedsInbox
        needs={[
          {
            id: 'a',
            ask: 'Ask A',
            weight: 'held',
            session: 'A',
            since: Date.parse('2026-01-15T07:55:00Z'),
            waited: 'since 7:55',
          },
          { id: 'b', ask: 'Ask B', weight: 'held', session: 'B', waited: 'since yesterday' },
          { id: 'c', ask: 'Ask C', weight: 'held', session: 'C', since: Number.NaN, waited: 'a while' },
          { id: 'd', ask: 'Ask D', weight: 'held', session: 'D', since: 'not a time', waited: 'a moment' },
          { id: 'e', ask: 'Ask E', weight: 'held', session: 'E', since: '2026-01-15T07:00:00Z' },
        ]}
      />,
    );
    const waits = [...container.querySelectorAll('[data-slot="needs-inbox-waited"]')].map((each) => [
      each.tagName,
      each.getAttribute('dateTime'),
    ]);
    expect(waits).toEqual([
      ['TIME', '2026-01-15T07:55:00.000Z'],
      ['SPAN', null],
      ['SPAN', null],
      ['SPAN', null],
    ]);
    expect(
      [...container.querySelectorAll('[data-slot="needs-inbox-ask"]')].map((each) => each.textContent),
    ).toEqual(['Ask E', 'Ask A', 'Ask B', 'Ask C', 'Ask D']);
  });

  it('counts and draws only the needs it knows how to group', () => {
    const odd = { id: 'odd', ask: 'Odd', weight: 'blocked', session: 'Odd' } as unknown as InboxNeed;
    const { container, rerender } = render(<NeedsInbox needs={[needs[0]!, odd]} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('1 session needs you');
    rerender(<NeedsInbox needs={[odd]} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Nothing needs you');
    expect(container.querySelector('[data-slot="needs-inbox"]')?.hasAttribute('data-empty')).toBe(true);
  });

  it('is text, not buttons, with nothing to follow', () => {
    render(<NeedsInbox needs={needs} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('OK the plan')).toBeTruthy();
  });

  it('says when nothing needs the person, in the status it keeps', () => {
    const { container, rerender } = render(<NeedsInbox needs={needs.slice(0, 1)} level={3} />);
    const status = screen.getByRole('status');
    expect(within(status).getByRole('heading', { level: 3 }).textContent).toBe('1 session needs you');
    expect(screen.getByRole('heading', { level: 4 }).textContent).toBe('Goes ahead unless you say');
    expect(container.querySelector('[data-slot="needs-inbox"]')?.hasAttribute('data-empty')).toBe(false);
    rerender(<NeedsInbox needs={[]} level={3} />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe('Nothing needs you');
    expect(container.querySelector('[data-slot="needs-inbox"]')?.hasAttribute('data-empty')).toBe(true);
    expect(screen.queryByRole('region')).toBeNull();
    expect(
      screen.getByText('Every session goes on without you for now. What needs you shows here.'),
    ).toBeTruthy();
  });
});
