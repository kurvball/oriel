import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConversationScreen } from './ConversationScreen.tsx';
import { positionOf, restarted, sped, stopped, toggled } from './player.ts';

describe('ConversationScreen', () => {
  it('shows the whole session settled at first, its steps folded, and a snapshot turn at the quiet depth', () => {
    render(<ConversationScreen />);
    expect(screen.getByRole('log', { name: 'Conversation' })).toBeTruthy();
    expect(screen.getAllByRole('article').length).toBeGreaterThan(2);
    expect(screen.getByText(/Three ideas stand out/)).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'Thanks.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Thanks.')).toBeTruthy();
  });

  it('plays, pauses, restarts and speeds up from where it is', () => {
    let player = stopped(10_000);
    expect(positionOf(player, 0, 10_000)).toBe(10_000);
    player = toggled(player, 1000, 10_000);
    expect(player).toMatchObject({ playing: true, at: 0, since: 1000 });
    expect(positionOf(player, 2000, 10_000)).toBe(4000);
    player = sped(player, 16, 2000, 10_000);
    expect(positionOf(player, 2100, 10_000)).toBe(5600);
    player = toggled(player, 2100, 10_000);
    expect(player).toMatchObject({ playing: false, at: 5600 });
    expect(restarted(player, 9)).toMatchObject({ playing: true, at: 0, since: 9 });
  });
});
