import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { TryFailures } from './TryFailures.tsx';
import * as stories from './TryFailures.stories.tsx';

describe('TryFailures', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('lists each failure with where it is and what was expected', () => {
    render(
      <TryFailures
        failures={[
          { line: 4, text: 'The status', expected: '201', got: null },
          { text: 'The page', expected: null, got: null },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem').map((each) => each.textContent);
    expect(items).toEqual(['Line 4 The status Expected 201, got nothing.', 'The page']);
    expect(screen.getByRole('list', { name: 'Fails' })).toBeTruthy();
  });

  it('says why it didn’t run, and draws nothing with nothing to say', () => {
    const { container, rerender } = render(
      <TryFailures broke={{ step: 'start the app', says: 'port in use' }} />,
    );
    expect(container.textContent).toBe('It didn’t run (start the app): port in use');
    rerender(<TryFailures failures={[]} />);
    expect(container.innerHTML).toBe('');
  });
});
