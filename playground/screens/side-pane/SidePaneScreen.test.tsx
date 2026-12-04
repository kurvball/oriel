import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SidePaneScreen } from './SidePaneScreen.tsx';

describe('SidePaneScreen', () => {
  it('draws the forked runs as a tree and a roster, and switches between documents', () => {
    render(<SidePaneScreen />);
    expect(screen.getAllByRole('treeitem')).toHaveLength(3);
    expect(
      screen.getByRole('article', { name: 'How the two checkouts answer a failed payment' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Release notes' }));
    expect(screen.getByRole('article', { name: 'Release 2.4' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Show what changed' })).toBeTruthy();
  });
});
