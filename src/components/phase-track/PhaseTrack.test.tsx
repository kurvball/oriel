import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { PhaseTrack } from './PhaseTrack.tsx';
import * as stories from './PhaseTrack.stories.tsx';

describe('PhaseTrack', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('marks the current phase as the step, held or not, and says where it stands', () => {
    render(
      <PhaseTrack
        phases={[
          { id: 'a', label: 'Plan', state: 'done' },
          { id: 'b', label: 'Build', state: 'held' },
          { id: 'c', label: 'Ship', state: 'next' },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(screen.getByText('Phase 2 of 3: Build, held')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Phases' })).toBeTruthy();
  });
});
