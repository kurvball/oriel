import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InboxScreen } from './InboxScreen.tsx';

describe('InboxScreen', () => {
  it('gathers open asks across runs by what waiting costs, and moves an answer to Decided', () => {
    render(<InboxScreen />);
    expect(screen.getByText('1 blocked · 1 going ahead · 1 your call')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try it' }));
    expect(screen.getByText('1 going ahead · 1 your call')).toBeTruthy();
    const row = screen.getByText(/Phase 2 is ready/).closest('li')!;
    fireEvent.click(within(row).getByRole('button', { name: 'Change' }));
    expect(screen.getByText('1 blocked · 1 going ahead · 1 your call')).toBeTruthy();
  });
});
