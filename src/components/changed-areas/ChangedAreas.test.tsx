import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { ChangedAreas } from './ChangedAreas.tsx';
import * as stories from './ChangedAreas.stories.tsx';

describe('ChangedAreas', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('draws each area in the image’s own pixels, and says how many changed', () => {
    const { container } = render(
      <ChangedAreas
        width={640}
        height={400}
        areas={[
          { x: 10, y: 20, width: 30, height: 40, label: 'The Pay button' },
          { x: 0, y: 0, width: 5, height: 5 },
        ]}
      >
        <img src="/shot.png" alt="The page" width={640} height={400} />
      </ChangedAreas>,
    );
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 640 400');
    const box = container.querySelector('rect');
    expect([box?.getAttribute('x'), box?.getAttribute('y'), box?.getAttribute('width')]).toEqual([
      '10',
      '20',
      '30',
    ]);
    expect(container.querySelector('[data-slot="changed-areas-summary"]')?.textContent).toBe(
      '2 areas changed: The Pay button.',
    );
    expect(container.querySelector('[data-slot="changed-areas"]')?.hasAttribute('data-changed')).toBe(true);
  });

  it('draws nothing over the image when no area changed', () => {
    const { container } = render(
      <ChangedAreas width={640} height={400} areas={[]}>
        <img src="/shot.png" alt="The page" width={640} height={400} />
      </ChangedAreas>,
    );
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('img')).not.toBeNull();
  });
});
