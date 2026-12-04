import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { TextDiff } from './TextDiff.tsx';
import * as stories from './TextDiff.stories.tsx';

const lines = (count: number, from = 1) => Array.from({ length: count }, (_, at) => `line ${from + at}`);

describe('TextDiff', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('keeps the lines around a change and folds the rest', () => {
    const base = lines(12).join('\n');
    const head = base.replace('line 6', 'line six');
    const { container } = render(<TextDiff base={base} head={head} context={2} />);
    const folds = [...container.querySelectorAll('summary')].map((each) => each.textContent);
    expect(folds).toEqual(['3 unchanged lines', '4 unchanged lines']);
    const changed = [...container.querySelectorAll('[data-slot="text-diff-line"]:not([data-kind="same"])')];
    expect(changed.map((each) => each.textContent)).toEqual(['6Removed: line 6', '6Added: line six']);
    expect(container.querySelector('[data-slot="text-diff"]')?.hasAttribute('data-changed')).toBe(true);
  });

  it('says when nothing changed, and when a side is missing', () => {
    render(<TextDiff base="one" head="one" />);
    expect(screen.getByText('No changes.')).toBeTruthy();
    const missing = render(<TextDiff base={null} head={'one\ntwo'} />);
    expect(missing.getByText('Not on the base.')).toBeTruthy();
    expect(missing.container.querySelectorAll('[data-kind="inserted"]')).toHaveLength(2);
  });
});
