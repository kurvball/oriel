import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Differences } from './Differences.tsx';
import * as stories from './Differences.stories.tsx';

describe('Differences', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('marks the words removed in base and added in head, each with its word for a screen reader', () => {
    const { container } = render(
      <Differences
        rows={[{ path: 'light tree line 4', base: 'button "Pay"', head: 'button "Pay now"', count: 2 }]}
      />,
    );
    expect(container.querySelector('del')?.textContent).toBe('Removed: "Pay"');
    expect(container.querySelector('ins')?.textContent).toBe('Added: "Pay now"');
    expect(screen.getByRole('rowheader').textContent).toBe('light tree line 4 (2 places)');
    expect(screen.getByRole('table', { name: 'Differences' })).toBeTruthy();
  });

  it('says a missing side, no differences, and what was set aside', () => {
    const { container } = render(
      <Differences rows={[{ path: 'status', base: '200', head: null }]} setAside="3 ids were set aside." />,
    );
    expect(container.querySelector('[data-slot="differences-absent"]')?.textContent).toBe('(absent)');
    expect(container.querySelector('ins, del')).toBeNull();
    expect(screen.getByText('3 ids were set aside.')).toBeTruthy();
    const none = render(<Differences rows={[]} />);
    expect(none.getByText('No differences.')).toBeTruthy();
    expect(none.container.querySelector('table')).toBeNull();
  });
});
