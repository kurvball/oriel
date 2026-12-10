import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { PageList } from './PageList.tsx';
import * as stories from './PageList.stories.tsx';

const GROUPS = [
  { pages: [{ id: 'overview', name: 'Overview' }] },
  {
    label: 'Areas',
    pages: [
      { id: 'basket', name: 'Basket', hint: 'apps/web/basket', count: 6 },
      { id: 'checkout', name: 'Checkout', hint: 'apps/web/checkout', count: 1 },
    ],
  },
];

describe('PageList', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('marks the current page, names each count, and keeps one row in the tab order', () => {
    render(<PageList groups={GROUPS} current="basket" onPage={() => undefined} />);
    const basket = screen.getByRole('button', { name: 'Basket 6 files' });
    expect(basket.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: 'Checkout 1 file' }).tabIndex).toBe(-1);
    expect(basket.tabIndex).toBe(0);
    expect(screen.getByRole('heading', { name: 'Areas' })).toBeTruthy();
  });

  it('finds pages by name or folder, opens the first on Enter, and clears on Escape', () => {
    const onPage = vi.fn();
    render(<PageList groups={GROUPS} onPage={onPage} />);
    const field = screen.getByRole('searchbox', { name: 'Find a page' });
    fireEvent.change(field, { target: { value: 'web/check' } });
    expect(screen.queryByRole('button', { name: /Basket/ })).toBeNull();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onPage).toHaveBeenCalledWith('checkout');
    fireEvent.change(field, { target: { value: 'nothing' } });
    expect(screen.getByRole('status').textContent).toBe('No page has “nothing” in its name.');
    fireEvent.keyDown(field, { key: 'Escape' });
    expect((field as HTMLInputElement).value).toBe('');
  });

  it('walks the rows and the current page’s sections with the arrow keys', () => {
    const onSection = vi.fn();
    render(
      <PageList
        groups={GROUPS}
        current="basket"
        sections={[{ id: 'what', title: 'What it does' }]}
        onPage={() => undefined}
        onSection={onSection}
      />,
    );
    const field = screen.getByRole('searchbox');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Basket 6 files' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'What it does' }));
    fireEvent.click(document.activeElement!);
    fireEvent.click(document.activeElement!);
    expect(onSection).toHaveBeenCalledTimes(2);
    expect(onSection).toHaveBeenCalledWith('what');
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(field);
  });

  it('puts its group labels at the heading level it is given', () => {
    render(<PageList groups={GROUPS} level={4} onPage={() => undefined} />);
    expect(screen.getAllByRole('heading', { level: 4 }).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
  });
});
