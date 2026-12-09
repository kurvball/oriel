import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { AgentRoster, type RosterAgent } from './AgentRoster.tsx';
import * as stories from './AgentRoster.stories.tsx';

const agents: RosterAgent[] = [
  { id: 'lead', name: 'The lead', model: 'large-model', now: 'Reviews', state: 'working' },
  {
    id: 'one',
    name: 'Member 1',
    role: 'Member',
    state: 'stopped',
    work: [
      {
        id: 'a',
        title: 'Rename',
        state: 'stopped',
        rounds: [{ outcome: 'stopped', said: 'Out of rounds.' }],
      },
      { id: 'b', title: 'Remove', state: 'done' },
    ],
  },
];

describe('AgentRoster', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('names each agent with its model and says its state in words', () => {
    render(<AgentRoster agents={agents} />);
    const list = screen.getByRole('list', { name: 'Agents' });
    const [lead, member] = within(list)
      .getAllByRole('listitem')
      .filter((each) => each.parentElement === list);
    expect(within(lead as HTMLElement).getByRole('heading', { level: 3 }).textContent).toBe('The lead');
    expect(lead?.querySelector('[data-slot="agent-roster-model"]')?.textContent).toBe('large-model');
    expect(lead?.querySelector('[data-slot="status-word"]')?.textContent).toBe('Working');
    expect(member?.querySelector('[data-slot="status-word"]')?.textContent).toBe('Stopped');
    expect(member?.querySelector('[data-slot="agent-roster-role"]')?.textContent).toBe('Member');
  });

  it('opens an agent on its work and each item’s rounds, against the limit', () => {
    const onOpenChange = vi.fn();
    render(<AgentRoster agents={agents} limit={3} onOpenChange={onOpenChange} />);
    const toggle = screen.getByRole('button', { name: 'Member 1 Its work: 2 items' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('list', { name: 'Member 1' })).toBeNull();
    fireEvent.click(toggle);
    expect(onOpenChange).toHaveBeenLastCalledWith(['one']);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const work = screen.getByRole('list', { name: 'Member 1' });
    expect(within(work).getByText('Out of rounds')).toBeTruthy();
    expect(within(work).getByText('Passed')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Rename: its rounds' })).toBeTruthy();
    expect(screen.getByText('1 of 3 rounds')).toBeTruthy();
    expect(screen.getByText('Each item gets up to 3 rounds of review.')).toBeTruthy();
    fireEvent.click(toggle);
    expect(onOpenChange).toHaveBeenLastCalledWith([]);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('list', { name: 'Member 1' })).toBeNull();
  });

  it('tells each agent’s work apart, says Stopped for an item stopped with rounds left, and leaves opening to an app that keeps open', () => {
    const two: RosterAgent[] = [
      ...agents,
      {
        id: 'two',
        name: 'Member 2',
        state: 'done',
        work: [{ id: 'c', title: 'Alerts', state: 'stopped', rounds: [{ outcome: 'back' }] }],
      },
    ];
    const onOpenChange = vi.fn();
    render(<AgentRoster agents={two} open={['two']} onOpenChange={onOpenChange} />);
    const first = screen.getByRole('button', { name: 'Member 1 Its work: 2 items' });
    fireEvent.click(first);
    expect(onOpenChange).toHaveBeenLastCalledWith(['two', 'one']);
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(
      screen.getByRole('button', { name: 'Member 2 Its work: 1 item' }).getAttribute('aria-expanded'),
    ).toBe('true');
    const second = screen.getByRole('list', { name: 'Member 2' });
    expect(second.querySelector('[data-slot="agent-roster-item-state"]')?.textContent).toBe('Stopped');
  });

  it('draws each agent’s mark before its name, unspoken, says where it works and each item’s phase', () => {
    render(
      <AgentRoster
        open={['one']}
        agents={[
          {
            id: 'one',
            name: 'Member 1',
            mark: <span>M</span>,
            where: 'shop-api',
            state: 'working',
            work: [
              { id: 'a', title: 'Rename', phase: 2, state: 'waits' },
              { id: 'b', title: 'Remove', state: 'done' },
            ],
          },
        ]}
      />,
    );
    const agent = screen.getByRole('heading', { level: 3, name: 'Member 1' }).closest('li');
    const mark = agent?.querySelector('[data-slot="agent-roster-mark"]');
    expect(mark?.getAttribute('aria-hidden')).toBe('true');
    expect(mark?.nextElementSibling?.getAttribute('data-slot')).toBe('agent-roster-name');
    expect(agent?.querySelector('[data-slot="agent-roster-where"]')?.textContent).toBe('In shop-api');
    const states = [...(agent?.querySelectorAll('[data-slot="agent-roster-item-state"]') ?? [])].map(
      (each) => each.textContent,
    );
    expect(states).toEqual(['Phase 2 · Waits', 'Passed']);
  });

  it('says when there are no agents yet', () => {
    render(<AgentRoster agents={[]} />);
    expect(screen.getByText('No agents yet')).toBeTruthy();
  });
});
