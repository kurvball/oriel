import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ASKS, NOW, RUNS } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { AskList } from './AskList.tsx';
import * as stories from './AskList.stories.tsx';

describe('AskList', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('groups open asks across runs by what waiting costs, oldest first, and counts them', () => {
    render(<AskList asks={ASKS} runs={RUNS} now={NOW} />);
    expect(screen.getByText('2 blocked · 1 going ahead · 1 your call')).toBeTruthy();
    const groups = screen.getAllByRole('region').filter((region) => region.dataset.slot === 'ask-list-group');
    expect(groups.map((group) => group.dataset.waiting)).toEqual(['blocked', 'going-ahead', 'your-call']);
    const blocked = within(groups[0]!).getAllByRole('listitem');
    expect(blocked.map((item) => item.textContent?.includes('Compare the two checkouts'))).toEqual([
      true,
      false,
    ]);
  });

  it('says nothing waits when nothing is open', () => {
    render(<AskList asks={ASKS.map((ask) => ({ ...ask, state: 'withdrawn' as const }))} />);
    expect(screen.getByText('Nothing waits on you.')).toBeTruthy();
  });
});
