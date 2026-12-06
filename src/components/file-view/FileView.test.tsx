import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { FileView } from './FileView.tsx';
import * as stories from './FileView.stories.tsx';

describe('FileView', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('marks a cell that changed with what it was, and a row the other side lacks', () => {
    render(
      <FileView
        side="head"
        outputs={[
          {
            file: 'totals.csv',
            columns: ['name', 'total'],
            rows: [
              ['Ada', '72.00'],
              ['Ben', '24.00'],
            ],
          },
        ]}
        against={[{ file: 'totals.csv', columns: ['total', 'name'], rows: [['70.00', 'Ada']] }]}
      />,
    );
    const table = screen.getByRole('table');
    const rows = within(table).getAllByRole('row');
    expect(rows[1]!.textContent).toBe('1Ada72.00 was 70.00');
    expect(rows[1]!.querySelector('[data-changed]')?.textContent).toBe('72.00 was 70.00');
    expect(rows[2]!.getAttribute('data-only')).toBe('true');
    expect(within(rows[2]!).getByRole('rowheader').textContent).toBe('Only on the head: 2');
    expect(screen.getByRole('heading', { level: 4, name: 'totals.csv' })).toBeTruthy();
    expect(screen.getByRole('table', { name: 'totals.csv' })).toBe(table);
  });

  it('marks a column the other side lacks, and a cell that was empty', () => {
    render(
      <FileView
        side="head"
        outputs={[{ file: 'totals.csv', columns: ['name', 'tax'], rows: [['Ada', '2.00']] }]}
        against={[{ file: 'totals.csv', columns: ['name'], rows: [['']] }]}
      />,
    );
    const tax = screen.getByRole('columnheader', { name: 'Only on the head: tax' });
    expect(tax.getAttribute('data-only')).toBe('true');
    const cells = screen.getAllByRole('cell');
    expect(cells.map((each) => each.textContent)).toEqual(['Ada was empty', '2.00']);
    expect(cells[1]!.getAttribute('data-only')).toBe('true');
  });

  it('marks lines the other side lacks, nests entries, and says what wasn’t written', () => {
    render(
      <FileView
        side="base"
        outputs={[
          { file: 'out', layout: 'dir', entries: [{ file: 'a.txt', lines: ['one', 'two'] }] },
          { file: 'b.csv', layout: 'missing' },
        ]}
        against={[{ file: 'out', entries: [{ file: 'a.txt', lines: ['one'] }] }]}
      />,
    );
    expect(screen.getByRole('heading', { level: 5, name: 'a.txt' })).toBeTruthy();
    const only = [...document.querySelectorAll('[data-slot="try-line"][data-only]')].map(
      (each) => each.textContent,
    );
    expect(only).toEqual(['Only on the base: two']);
    expect(screen.getByText('b.csv wasn’t written.')).toBeTruthy();
  });

  it('tells not run from wrote nothing', () => {
    const { rerender } = render(<FileView side="head" outputs={null} />);
    expect(screen.getByText('Not run yet.')).toBeTruthy();
    rerender(<FileView side="head" outputs={[]} />);
    expect(screen.getByText('It wrote nothing.')).toBeTruthy();
  });
});
