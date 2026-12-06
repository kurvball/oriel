import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { PhasePlan, type PlanPhase } from './PhasePlan.tsx';
import * as stories from './PhasePlan.stories.tsx';

const described = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');

const phases: PlanPhase[] = [
  { id: 'a', title: 'Results load fast', state: 'merged', status: 'Merged in #41' },
  {
    id: 'b',
    title: 'Save a search',
    state: 'building',
    items: [
      { id: 'x', title: 'A Save button', state: 'done' },
      { id: 'y', title: 'The side list', state: 'building', who: 'A member builds it', change: 'new' },
    ],
    tries: [
      { title: 'Save one', works: true, said: 'you, at 9:03' },
      { title: 'Rename one', works: false },
      { title: 'Remove one', works: null },
    ],
  },
  { id: 'c', title: 'Alerts', state: 'later' },
];

describe('PhasePlan', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('names each phase by its number and title, says where it stands, and opens what is under way first', () => {
    const onOpenChange = vi.fn();
    render(<PhasePlan title="Saved searches" phases={phases} onOpenChange={onOpenChange} />);
    const list = screen.getByRole('list', { name: 'Phases' });
    expect(within(list).getAllByRole('heading', { level: 3 })).toHaveLength(3);
    const merged = screen.getByRole('button', { name: 'Phase 1 of 3: Results load fast' });
    expect(merged.getAttribute('aria-expanded')).toBe('false');
    expect(described(merged)).toBe('Merged in #41');
    const building = screen.getByRole('button', { name: 'Phase 2 of 3: Save a search' });
    expect(building.getAttribute('aria-expanded')).toBe('true');
    expect(described(building)).toBe('Being built');
    expect(screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' }).getAttribute('aria-expanded')).toBe(
      'false',
    );
    fireEvent.click(merged);
    expect(merged.getAttribute('aria-expanded')).toBe('true');
    expect(onOpenChange).toHaveBeenLastCalledWith(['b', 'a']);
  });

  it('opens and folds every phase at once', () => {
    render(<PhasePlan title="Saved searches" phases={phases} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open all' }));
    expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(3);
    expect(screen.queryAllByRole('button', { expanded: false })).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Fold all' }));
    expect(screen.queryAllByRole('button', { expanded: true })).toHaveLength(0);
  });

  it('reads each item with its number and state, and each try with what was said', () => {
    const { container } = render(<PhasePlan title="Saved searches" phases={phases} />);
    const items = container.querySelectorAll('[data-slot="phase-plan-item"]');
    expect(items[0]?.textContent).toBe('Item 1: A Save button Done');
    expect(items[1]?.textContent).toBe('Item 2: The side list Building New A member builds it');
    expect(screen.getByRole('heading', { name: '2 items' })).toBeTruthy();
    const tries = [...container.querySelectorAll('[data-slot="phase-plan-try"]')].map(
      (each) => each.textContent,
    );
    expect(tries).toEqual([
      'Save one It works · you, at 9:03',
      'Rename one It doesn’t',
      'Remove one Not tried yet',
    ]);
  });

  it('says why a phase not merged yet has no items, and shows no items part for a merged one without', () => {
    const { container, rerender } = render(
      <PhasePlan title="Saved searches" phases={phases} open={['a', 'c']} />,
    );
    expect(screen.getByRole('heading', { name: 'Items' })).toBeTruthy();
    expect(container.querySelectorAll('[data-slot="phase-plan-later"]')).toHaveLength(1);
    expect(screen.getByText('Planned once the phase before it is in.')).toBeTruthy();
    const later = phases.map((phase) =>
      phase.id === 'c' ? { ...phase, later: 'Once saving works.' } : phase,
    );
    rerender(<PhasePlan title="Saved searches" phases={later} open={['c']} />);
    expect(screen.getByText('Once saving works.')).toBeTruthy();
  });

  it('opens what is under way first when the phases come after it opened', () => {
    const { rerender } = render(<PhasePlan title="Saved searches" phases={[]} loading />);
    rerender(<PhasePlan title="Saved searches" phases={phases} />);
    expect(
      screen.getByRole('button', { name: 'Phase 2 of 3: Save a search' }).getAttribute('aria-expanded'),
    ).toBe('true');
    expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(1);
  });

  it('asks about a phase or an item', () => {
    const onAsk = vi.fn();
    render(<PhasePlan title="Saved searches" phases={phases} onAsk={onAsk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ask about The side list' }));
    expect(onAsk).toHaveBeenLastCalledWith({ phase: 'b', item: 'y' });
    fireEvent.click(screen.getByRole('button', { name: 'Ask about Save a search' }));
    expect(onAsk).toHaveBeenLastCalledWith({ phase: 'b' });
  });

  it('opens the phase it is sent to and moves focus there, each time it is sent', () => {
    const { rerender } = render(
      <PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'c', count: 1 }} />,
    );
    const later = screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' });
    expect(later.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(later);
    fireEvent.click(later);
    later.blur();
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'c', count: 2 }} />);
    expect(later.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(later);
  });

  it('moves focus to a phase it is sent to while it opens, once the phase is there', () => {
    const { rerender } = render(
      <PhasePlan title="Saved searches" phases={[]} loading goTo={{ phase: 'c', count: 1 }} />,
    );
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'c', count: 1 }} />);
    const later = screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' });
    expect(later.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(later);
  });

  it('moves focus once for each count, not again when its phases reload or a phase comes back', () => {
    const elsewhere = document.createElement('button');
    document.body.append(elsewhere);
    onTestFinished(() => elsewhere.remove());
    const goTo = { phase: 'c', count: 1 };
    const { rerender } = render(<PhasePlan title="Saved searches" phases={phases} goTo={goTo} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' }));
    elsewhere.focus();
    rerender(<PhasePlan title="Saved searches" phases={[]} loading goTo={goTo} />);
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={goTo} />);
    expect(document.activeElement).toBe(elsewhere);
    rerender(<PhasePlan title="Saved searches" phases={phases.slice(0, 2)} goTo={goTo} />);
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={goTo} />);
    expect(document.activeElement).toBe(elsewhere);
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'c', count: 2 }} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' }));
  });

  it('moves focus again to a phase sent anew after another', () => {
    const later = () => screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' });
    const { rerender } = render(
      <PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'c', count: 1 }} />,
    );
    expect(document.activeElement).toBe(later());
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'b', count: 2 }} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Phase 2 of 3: Save a search' }));
    rerender(<PhasePlan title="Saved searches" phases={phases} goTo={{ phase: 'c', count: 1 }} />);
    expect(document.activeElement).toBe(later());
  });

  it('leaves opening to the app that keeps open, and still moves focus', () => {
    render(
      <PhasePlan title="Saved searches" phases={phases} open={['b', 'c']} goTo={{ phase: 'c', count: 1 }} />,
    );
    const later = screen.getByRole('button', { name: 'Phase 3 of 3: Alerts' });
    expect(later.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(later);
  });

  it('says when there is no plan yet, and when it is opening', () => {
    const { rerender } = render(<PhasePlan title="Saved searches" phases={[]} />);
    expect(screen.getByText('No plan yet')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<PhasePlan title="Saved searches" phases={[]} loading />);
    expect(screen.getByRole('status').textContent).toBe('Opening the plan');
    expect(screen.getByRole('region', { name: 'Saved searches' }).getAttribute('aria-busy')).toBe('true');
  });
});
