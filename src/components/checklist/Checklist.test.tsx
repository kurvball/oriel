import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Checklist, type ChecklistItem } from './Checklist.tsx';
import * as stories from './Checklist.stories.tsx';

const items: ChecklistItem[] = [
  { id: 'a', label: 'Copy the branch', state: 'done', took: 4_000 },
  { id: 'b', label: 'Install', state: 'now' },
  { id: 'c', label: 'Open the page', state: 'next' },
];

describe('Checklist', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says each item’s state after its label, and marks the one under way as the current step', () => {
    render(<Checklist items={items} />);
    const list = screen.getByRole('list', { name: 'Checklist' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Copy the branch, done',
      'Install, under way',
      'Open the page, next',
    ]);
    expect(rows[1]?.getAttribute('aria-current')).toBe('step');
    expect(rows[0]?.getAttribute('aria-current')).toBeNull();
  });

  it('numbers the items not done, checks the ones done, and counts them', () => {
    const { container } = render(<Checklist items={items} numbered counted />);
    const marks = [...container.querySelectorAll('[data-slot="checklist-mark"]')];
    expect(marks.map((mark) => mark.textContent)).toEqual(['', '2', '3']);
    expect(marks[0]?.querySelector('svg')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('1 of 3 done');
  });

  it('says how long each done item took and Now for the one under way', () => {
    const { container } = render(<Checklist items={items} timed />);
    const times = [...container.querySelectorAll('[data-slot="checklist-time"]')].map(
      (each) => each.textContent,
    );
    expect(times).toEqual(['4s', 'Now', '']);
    render(<Checklist items={items} timed words={{ took: (ms) => `${ms / 1000} seconds` }} />);
    expect(screen.getByText('4 seconds')).toBeTruthy();
  });

  it('says All done once every item is', () => {
    render(<Checklist items={items.map((item) => ({ ...item, state: 'done' }))} counted />);
    expect(screen.getByRole('status').textContent).toBe('All done');
  });
});
