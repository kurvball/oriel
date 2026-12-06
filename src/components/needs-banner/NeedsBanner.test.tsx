import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { NeedsBanner, type Need } from './NeedsBanner.tsx';
import * as stories from './NeedsBanner.stories.tsx';

const plan: Need = {
  id: 'plan',
  ask: 'Approve the plan',
  why: 'The plan needs your approval',
  actions: [
    { id: 'approve', label: 'Approve it', does: 'answer' },
    { id: 'change', label: 'Change it', does: 'tell' },
  ],
};

const owner: Need = {
  id: 'owner',
  ask: 'Say whether guest orders join accounts',
  why: 'The agent asked the product owner',
  for: { name: 'Robin', role: 'product owner' },
  actions: [{ id: 'remind', label: 'Remind Robin', does: 'own' }],
};

describe('NeedsBanner', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('puts the first need now, with its main action and the rest in a menu', () => {
    const onAct = vi.fn();
    render(<NeedsBanner needs={[plan, owner]} onAct={onAct} onQuote={() => {}} />);
    const banner = screen.getByRole('region', { name: 'Needs you' });
    expect(within(banner).getByText('Now')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Approve it' }));
    expect(onAct).toHaveBeenCalledWith(plan, plan.actions[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Change it', hidden: true }));
    expect(onAct).toHaveBeenLastCalledWith(plan, plan.actions[1]);
    expect(screen.getAllByRole('button', { name: 'Ask about this', hidden: true })).toHaveLength(2);
  });

  it('names an icon action by the word it shows, and describes it by its label', () => {
    const tell: Need = {
      ...plan,
      actions: [{ id: 'tell', label: 'Say what to change', does: 'tell', icon: <svg />, shown: 'Tell' }],
    };
    render(<NeedsBanner needs={[tell]} onAct={() => {}} />);
    const button = screen.getByRole('button', { name: 'Tell' });
    const ids = (button.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.map((id) => document.getElementById(id)?.textContent).join(' ')).toBe('Say what to change');
  });

  it('opens the rest, then moves focus to Show less, and back', () => {
    render(<NeedsBanner needs={[plan, owner]} onAct={() => {}} />);
    const more = screen.getByRole('button', { name: '1 more' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(more);
    const less = screen.getByRole('button', { name: 'Show less' });
    expect(document.activeElement).toBe(less);
    expect(screen.getByRole('heading', { name: 'Then' })).toBeTruthy();
    expect(document.querySelector('[data-slot="needs-banner-for"]')?.textContent).toBe(
      'For Robin, product owner: ',
    );
    fireEvent.click(less);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '1 more' }));
  });

  it('opens to a marked need and focuses its main action', () => {
    render(<NeedsBanner needs={[plan, owner]} marked="owner" onAct={() => {}} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remind Robin' }));
  });

  it('keeps every action, out of reach, while what needs the person is unavailable', () => {
    const onAct = vi.fn();
    const onRetry = vi.fn();
    render(<NeedsBanner needs={[plan]} unavailable="Can’t connect" onRetry={onRetry} onAct={onAct} />);
    const approve = screen.getByRole('button', { name: 'Approve it' });
    expect(approve.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(approve);
    fireEvent.click(screen.getByRole('button', { name: 'Change it', hidden: true }));
    expect(onAct).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('keeps Retry focusable but out of reach while it tries, and Bring it back now while unavailable', () => {
    const onRetry = vi.fn();
    const onBringBack = vi.fn();
    render(
      <NeedsBanner
        needs={[plan]}
        aside={[{ need: owner, back: '15:40' }]}
        defaultOpen
        unavailable="Can’t connect"
        retrying
        onRetry={onRetry}
        onBringBack={onBringBack}
        onAct={() => {}}
      />,
    );
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect(retry.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(retry);
    fireEvent.click(screen.getByRole('button', { name: 'Bring it back now' }));
    expect(onRetry).not.toHaveBeenCalled();
    expect(onBringBack).not.toHaveBeenCalled();
  });

  it('opens to a need marked again after the person folded it', () => {
    const { rerender } = render(<NeedsBanner needs={[plan, owner]} marked="owner" onAct={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    rerender(<NeedsBanner needs={[plan, owner]} onAct={() => {}} />);
    expect(screen.getByRole('button', { name: '1 more' })).toBeTruthy();
    rerender(<NeedsBanner needs={[plan, owner]} marked="owner" onAct={() => {}} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remind Robin' }));
  });

  it('leaves focus where it is when a marked need moves to now', () => {
    const { rerender } = render(
      <>
        <input aria-label="Elsewhere" />
        <NeedsBanner needs={[plan, owner]} marked="owner" onAct={() => {}} />
      </>,
    );
    const elsewhere = screen.getByRole('textbox', { name: 'Elsewhere' });
    elsewhere.focus();
    rerender(
      <>
        <input aria-label="Elsewhere" />
        <NeedsBanner needs={[owner]} marked="owner" onAct={() => {}} />
      </>,
    );
    expect(document.activeElement).toBe(elsewhere);
  });

  it('stays as the app holds it when open is controlled', () => {
    const onOpenChange = vi.fn();
    render(<NeedsBanner needs={[plan, owner]} open={false} onOpenChange={onOpenChange} onAct={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '1 more' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: '1 more' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('says when nothing needs the person, and draws nothing unless asked to', () => {
    const { container, rerender } = render(<NeedsBanner needs={[]} onAct={() => {}} />);
    expect(container.innerHTML).toBe('');
    rerender(<NeedsBanner needs={[]} cleared carriesOn="The agents go on" onAct={() => {}} />);
    expect(screen.getByRole('status').textContent).toContain('Nothing needs you now');
  });
});
