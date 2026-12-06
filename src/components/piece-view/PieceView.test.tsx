import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { PieceView } from './PieceView.tsx';
import * as stories from './PieceView.stories.tsx';

const clean = { threw: null, errors: [], violations: [], screenshot: null };

describe('PieceView', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('shows each scheme, marking tree lines the other side lacks, with its problems and screenshot', () => {
    render(
      <PieceView
        side="head"
        schemes={{
          light: {
            ...clean,
            tree: '- button "Pay now"\n- text: Two items',
            violations: [{ id: 'color-contrast', help: 'Enough contrast' }],
            screenshot: '/shots/light.png',
          },
        }}
        against={{ light: { ...clean, tree: '- button "Pay"\n- text: Two items' } }}
      />,
    );
    expect(screen.getByRole('heading', { level: 4, name: 'The light scheme' })).toBeTruthy();
    const only = [...document.querySelectorAll('[data-slot="try-line"][data-only]')].map((each) =>
      each.textContent?.trimEnd(),
    );
    expect(only).toEqual(['Only on the head: - button "Pay now"']);
    expect(screen.getByRole('list', { name: 'Accessibility problems' }).textContent).toBe(
      'color-contrast Enough contrast',
    );
    expect(screen.getByRole('img', { name: 'The component in the light scheme' }).getAttribute('src')).toBe(
      '/shots/light.png',
    );
  });

  it('shows the live view the app draws, and says when it threw or hasn’t run', () => {
    const { rerender } = render(
      <PieceView side="base">
        <p>Live</p>
      </PieceView>,
    );
    expect(screen.getByText('Live')).toBeTruthy();
    expect(screen.queryByText('Not run yet.')).toBeNull();
    rerender(<PieceView side="base" schemes={{ dark: { ...clean, tree: null, threw: 'boom' } }} />);
    expect(screen.getByText('It threw: boom')).toBeTruthy();
    rerender(
      <PieceView
        side="base"
        schemes={{ dark: { tree: '- button "Pay"', threw: '', errors: [], violations: [] } }}
      />,
    );
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByText(/It threw/)).toBeNull();
    expect(document.querySelector('[data-slot="piece-view-tree"]')?.textContent).toBe('- button "Pay"');
    rerender(<PieceView side="base" />);
    expect(screen.getByText('Not run yet.')).toBeTruthy();
  });
});
