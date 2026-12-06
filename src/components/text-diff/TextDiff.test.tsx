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
  it('sets base beside head, pairing a run removed with the run added after it', () => {
    const base = ['one', 'two', 'three', 'four'].join('\n');
    const head = ['one', 'two 2', 'three 3', 'extra', 'four'].join('\n');
    const { container } = render(<TextDiff base={base} head={head} layout="split" />);
    const diff = container.querySelector('[data-slot="text-diff"]')!;
    expect(diff.getAttribute('data-layout')).toBe('split');
    const rows = [...container.querySelectorAll('[data-slot="text-diff-row"]')];
    const sides = (row: Element) =>
      [...row.querySelectorAll('[data-slot="text-diff-side"]')].map(
        (side) => `${side.getAttribute('data-kind')}:${side.textContent}`,
      );
    expect(rows.map(sides)).toEqual([
      ['same:1one', 'same:1one'],
      ['deleted:2Removed: two', 'inserted:2Added: two 2'],
      ['deleted:3Removed: three', 'inserted:3Added: three 3'],
      ['none:', 'inserted:4Added: extra'],
      ['same:4four', 'same:5four'],
    ]);
    expect(rows[1]!.querySelector('ins')?.textContent).toBe(' 2');
    expect(rows[0]!.querySelectorAll('[data-side="head"][aria-hidden="true"]')).toHaveLength(1);
    expect(rows[1]!.querySelectorAll('[aria-hidden="true"][data-slot="text-diff-side"]')).toHaveLength(0);
    expect(container.querySelector('[data-slot="text-diff-heads"]')?.textContent).toBe('BaseHead');
  });

  it('folds unchanged rows side by side as it folds lines', () => {
    const base = lines(12).join('\n');
    const head = base.replace('line 6', 'line six');
    const { container } = render(
      <TextDiff
        base={base}
        head={head}
        context={2}
        layout="split"
        words={{ base: 'Before', head: 'After' }}
      />,
    );
    expect([...container.querySelectorAll('summary')].map((each) => each.textContent)).toEqual([
      '3 unchanged lines',
      '4 unchanged lines',
    ]);
    expect(container.querySelectorAll('[data-slot="text-diff-row"][data-changed]')).toHaveLength(1);
    expect(container.querySelector('[data-slot="text-diff-heads"]')?.textContent).toBe('BeforeAfter');
  });

  it('leaves the head blank beside lines only removed, and keeps the line layout as it was', () => {
    const base = lines(4).join('\n');
    const head = ['line 1', 'line 4'].join('\n');
    const { container, rerender } = render(<TextDiff base={base} head={head} layout="split" />);
    const sides = [
      ...container.querySelectorAll('[data-slot="text-diff-row"][data-changed] [data-slot="text-diff-side"]'),
    ].map((side) => `${side.getAttribute('data-side')}:${side.getAttribute('data-kind')}`);
    expect(sides).toEqual(['base:deleted', 'head:none', 'base:deleted', 'head:none']);
    expect(container.querySelector('[data-slot="text-diff"]')?.getAttribute('data-layout')).toBe('split');
    rerender(<TextDiff base={base} head={head} />);
    expect(container.querySelector('[data-slot="text-diff"]')?.hasAttribute('data-layout')).toBe(false);
  });
});
