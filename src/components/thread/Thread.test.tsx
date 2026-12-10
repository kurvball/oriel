import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Thread } from './Thread.tsx';
import * as stories from './Thread.stories.tsx';

describe('Thread', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a log of turns, with a way back to the latest when the person scrolled away', () => {
    const { rerender } = render(<Thread turns={[]} following />);
    expect(screen.getByRole('log', { name: 'Conversation' }).textContent).toBe('No messages yet.');
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
    rerender(<Thread turns={[]} following={false} words={{ jump: 'Back to now' }} />);
    expect(screen.getByRole('button', { name: 'Back to now' })).toBeTruthy();
  });

  it('says a turn once, when it settles, and never word by word', () => {
    const streaming = {
      id: 't',
      run: 'r',
      speaker: { kind: 'agent' as const, name: 'Claude' },
      text: 'Half',
      state: 'streaming' as const,
      steps: [],
      attachments: [],
      started: '2026-01-15T12:00:00Z',
    };
    const { rerender } = render(<Thread turns={[streaming]} following paced={false} />);
    expect(screen.getByRole('log').getAttribute('aria-live')).toBe('off');
    expect(screen.getByRole('status').textContent).toBe('');
    rerender(
      <Thread turns={[{ ...streaming, text: 'Half done.', state: 'done' }]} following paced={false} />,
    );
    expect(screen.getByRole('status').textContent).toBe('Claude: Half done.');
  });

  it("doesn't read the person's own message back to them", () => {
    const mine = {
      id: 'p',
      run: 'r',
      speaker: { kind: 'person' as const, name: 'You' },
      text: 'Fix it.',
      state: 'done' as const,
      steps: [],
      attachments: [],
      started: '2026-01-15T12:00:00Z',
    };
    const { rerender } = render(<Thread turns={[]} following paced={false} />);
    rerender(<Thread turns={[mine]} following paced={false} />);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('in the daybook, draws a line at each new day, saying Today and Yesterday against now', () => {
    const at = (day: number, hour: number) => new Date(2026, 0, day, hour).toISOString();
    const said = (id: string, started: string, kind: 'person' | 'agent' = 'agent') => ({
      id,
      run: 'r',
      speaker: { kind, name: kind === 'person' ? 'Robin' : 'Claude' },
      text: `Said ${id}.`,
      state: 'done' as const,
      steps: [],
      attachments: [],
      started,
    });
    const turns = [
      said('a', at(12, 10), 'person'),
      said('b', at(12, 11)),
      said('c', at(14, 9), 'person'),
      said('d', at(15, 9)),
    ];
    const { container, rerender } = render(
      <Thread
        turns={turns}
        look="daybook"
        now={new Date(2026, 0, 15, 12).getTime()}
        paced={false}
        words={{ day: () => 'Monday' }}
      />,
    );
    expect(screen.getAllByRole('separator').map((line) => line.getAttribute('aria-label'))).toEqual([
      'Monday',
      'Yesterday',
      'Today',
    ]);
    expect(container.querySelector('[data-slot="thread"]')?.getAttribute('data-look')).toBe('daybook');
    expect(
      [...container.querySelectorAll('[data-slot="turn"]')].every(
        (turn) => turn.getAttribute('data-look') === 'daybook',
      ),
    ).toBe(true);
    rerender(
      <Thread
        turns={turns.slice(0, 2)}
        look="daybook"
        now={new Date(2026, 0, 12, 12).getTime()}
        paced={false}
      />,
    );
    expect(screen.queryByRole('separator')).toBeNull();
  });

  it('in the daybook, names a single past day, skips a turn it can’t date, and keeps time without now', () => {
    const said = (id: string, started: string) => ({
      id,
      run: 'r',
      speaker: { kind: 'agent' as const, name: 'Claude' },
      text: `Said ${id}.`,
      state: 'done' as const,
      steps: [],
      attachments: [],
      started,
    });
    const lines = () => screen.queryAllByRole('separator').map((line) => line.getAttribute('aria-label'));
    const zone = { locale: 'en-US', timeZone: 'UTC' };
    const now = Date.parse('2026-03-10T12:00:00Z');
    const { rerender, unmount } = render(
      <Thread
        turns={[said('a', '2026-03-02T09:00:00Z'), said('b', '2026-03-02T10:00:00Z')]}
        look="daybook"
        now={now}
        paced={false}
        {...zone}
      />,
    );
    expect(lines()).toEqual(['Monday, March 2']);
    rerender(
      <Thread
        turns={[said('a', '2025-03-02T09:00:00Z'), said('b', 'soon'), said('c', '2025-03-02T10:00:00Z')]}
        look="daybook"
        now={now}
        paced={false}
        {...zone}
      />,
    );
    expect(lines()).toEqual(['Sunday, March 2, 2025']);
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12);
    unmount();
    render(
      <Thread
        turns={[said('a', yesterday.toISOString()), said('b', today.toISOString())]}
        look="daybook"
        paced={false}
      />,
    );
    expect(lines()).toEqual(['Yesterday', 'Today']);
  });
});
