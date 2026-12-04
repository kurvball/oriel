import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ago, NOW } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Elapsed } from './Elapsed.tsx';
import * as stories from './Elapsed.stories.tsx';

describe('Elapsed', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a time with a machine-readable duration', () => {
    const { container } = render(<Elapsed from={ago(3723)} now={NOW} />);
    const time = container.querySelector('time')!;
    expect([time.textContent, time.getAttribute('datetime')]).toEqual(['1h 2m', 'PT1H2M3S']);
  });
});
