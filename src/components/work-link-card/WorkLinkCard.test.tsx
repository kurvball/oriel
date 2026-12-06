import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { WorkLinkCard } from './WorkLinkCard.tsx';
import * as stories from './WorkLinkCard.stories.tsx';

describe('WorkLinkCard', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('bands where it stands above what it is, and leaves out what it is not given', () => {
    const { container } = render(
      <WorkLinkCard
        title="Saved carts across devices"
        attention="needs"
        state="Decision"
        kind="Path"
        place="Shop"
      />,
    );
    const slots = [...container.querySelectorAll('[data-slot]')].map((node) =>
      node.getAttribute('data-slot'),
    );
    expect(slots).toEqual([
      'work-link-card',
      'work-link-card-state',
      'work-link-card-stands',
      'attention-mark',
      'attention-mark-dot',
      'work-link-card-kicker',
      'work-link-card-title',
    ]);
    expect(container.querySelector('[data-slot="work-link-card-stands"]')?.textContent).toBe(
      'Needs you · Decision',
    );
    expect(container.querySelector('[data-slot="work-link-card-kicker"]')?.textContent).toBe('Path · Shop');
  });
});
