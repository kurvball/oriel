import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Callout } from './Callout.tsx';
import * as stories from './Callout.stories.tsx';

describe('Callout', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a note that says its tone in a word', () => {
    render(<Callout tone="warning">Careful.</Callout>);
    expect(screen.getByRole('note').textContent).toBe('WarningCareful.');
  });
});
