import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { ProseDiff } from './ProseDiff.tsx';
import * as stories from './ProseDiff.stories.tsx';

describe('ProseDiff', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('marks added and removed words in ins and del, each with its word for a screen reader', () => {
    const { container } = render(
      <ProseDiff before="Gift messages at checkout." after="Gift notes at checkout, today." />,
    );
    expect([...container.querySelectorAll('ins')].map((each) => each.textContent)).toEqual([
      'Added: notes',
      'Added: checkout, today.',
    ]);
    expect([...container.querySelectorAll('del')].map((each) => each.textContent)).toEqual([
      'Removed: messages',
      'Removed: checkout.',
    ]);
  });

  it('says a rewritten run once, and never says a lone space', () => {
    const { container } = render(<ProseDiff before="Ship it on Monday." after="Ship it after the review." />);
    expect(container.textContent).toBe('Ship it Removed: on Monday.Added: after the review.');
    const spaced = render(<ProseDiff before="one two" after="one  two" />);
    expect(spaced.container.querySelectorAll('ins, del')).toHaveLength(0);
  });
});
