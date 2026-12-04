import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { StreamingText } from './StreamingText.tsx';
import * as stories from './StreamingText.stories.tsx';

describe('StreamingText', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is busy while it streams, so it is announced once it settles', () => {
    const { container, rerender } = render(<StreamingText text="Half a" streaming paced={false} />);
    expect(container.firstElementChild?.getAttribute('aria-busy')).toBe('true');
    rerender(<StreamingText text="Half a sentence." paced={false} />);
    expect(container.firstElementChild?.hasAttribute('aria-busy')).toBe(false);
    expect(screen.getByText('Half a sentence.')).toBeTruthy();
  });

  it('says it is waiting in its own words before the first one arrives', () => {
    render(<StreamingText text="" streaming words={{ waiting: 'Reading first…' }} />);
    expect(screen.getByText('Reading first…')).toBeTruthy();
  });
});
