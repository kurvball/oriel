import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TokensScreen } from './TokensScreen.tsx';

describe('TokensScreen', () => {
  it('lists every colour, space and text token by its custom property', () => {
    render(<TokensScreen />);
    expect(screen.getByRole('heading', { level: 1, name: 'Tokens' })).toBeTruthy();
    for (const name of ['--background', '--oriel-working', '--oriel-space-4', '--oriel-text-sm']) {
      expect(screen.getByText(name)).toBeTruthy();
    }
  });
});
