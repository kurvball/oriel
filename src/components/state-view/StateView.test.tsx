import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { StateView } from './StateView.tsx';
import * as stories from './StateView.stories.tsx';

describe('StateView', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('announces a busy state as a status, and a settled one not at all', () => {
    const { rerender } = render(<StateView kind="generating" />);
    expect(screen.getByRole('status').textContent).toContain('Writing…');
    rerender(<StateView kind="offline" words={{ titles: { offline: 'No network' } as never }} />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('region', { name: 'No network' })).toBeTruthy();
  });
});
