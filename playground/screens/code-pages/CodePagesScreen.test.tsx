import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CodePagesScreen } from './CodePagesScreen.tsx';

describe('CodePagesScreen', () => {
  it('opens an area page from the list, then a file from its map, with a note beside each function', () => {
    render(<CodePagesScreen />);
    expect(screen.getByRole('heading', { level: 2, name: 'shop' })).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Pages' })).getByRole('button', { name: /^Basket/ }),
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Basket' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Where to start reading' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^total\.ts apps/ }));
    expect(screen.getByRole('region', { name: 'The text of apps/web/basket/total.ts' })).toBeTruthy();
    expect(screen.getAllByRole('note').map((note) => note.textContent)).toEqual([
      expect.stringContaining('lineTotal'),
      expect.stringContaining('totalOf'),
      expect.stringContaining('shownTotal'),
    ]);
  });

  it('shows a withheld file without its text, and goes back to the pages', () => {
    render(<CodePagesScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Files' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /\.env\.production/ }));
    expect(screen.getByText('This file is withheld, so its text isn’t shown.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pages' }));
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeTruthy();
  });
});
