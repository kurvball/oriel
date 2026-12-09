import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { PageView } from './PageView.tsx';
import * as stories from './PageView.stories.tsx';
import { targetOf } from './target.ts';

const SECTION = {
  id: 'start',
  heading: 'Where to start',
  blocks: [
    {
      kind: 'text' as const,
      text: 'Read [`total.ts`](apps/web/basket/total.ts#L12) and [Payments](area:pay).',
    },
  ],
};

describe('PageView', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('reads a link as a page it knows, or a file with its line', () => {
    const pages = new Set(['area:pay']);
    expect(targetOf('area:pay', pages)).toEqual({ kind: 'page', id: 'area:pay' });
    expect(targetOf('apps/web/total.ts#L12-L20', pages)).toEqual({
      kind: 'file',
      path: 'apps/web/total.ts',
      line: 12,
    });
    expect(targetOf('./README.md', pages)).toEqual({ kind: 'file', path: 'README.md' });
    expect(targetOf('https://example.com', pages)).toBeNull();
    expect(targetOf('#top', pages)).toBeNull();
    expect(targetOf('/etc/passwd', pages)).toBeNull();
  });

  it('opens the pages and files its words name', () => {
    const onOpen = vi.fn();
    const { container } = render(
      <PageView
        title="Basket"
        trail={[{ label: 'Overview', page: 'overview' }, { label: 'apps/web/basket' }]}
        sections={[SECTION]}
        pages={['area:pay']}
        changed={['apps/web/basket/total.ts']}
        onOpen={onOpen}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'total.ts' }));
    expect(onOpen).toHaveBeenLastCalledWith({ kind: 'file', path: 'apps/web/basket/total.ts', line: 12 });
    fireEvent.click(screen.getByRole('button', { name: 'Payments' }));
    expect(onOpen).toHaveBeenLastCalledWith({ kind: 'page', id: 'area:pay' });
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));
    expect(onOpen).toHaveBeenLastCalledWith({ kind: 'page', id: 'overview' });
    expect(screen.getByText('1 file has changed since.')).toBeTruthy();
    container.querySelector('details')!.open = true;
    fireEvent.click(screen.getByRole('button', { name: 'Open apps/web/basket/total.ts, changed' }));
    expect(onOpen).toHaveBeenLastCalledWith({ kind: 'file', path: 'apps/web/basket/total.ts' });
  });

  it('draws links as text when nothing opens them, and says when the page is still coming', () => {
    const { rerender } = render(<PageView title="Basket" sections={[SECTION]} pages={['area:pay']} />);
    expect(screen.queryByRole('button', { name: 'Payments' })).toBeNull();
    rerender(<PageView title="Basket" state="loading" />);
    expect(screen.getByRole('status').textContent).toBe('Reading the page…');
    expect(screen.getByRole('article', { name: 'Basket' }).getAttribute('aria-busy')).toBe('true');
    rerender(<PageView title="Basket" state="failed" why="gone." />);
    expect(screen.getByText('This page couldn’t be read: gone.')).toBeTruthy();
  });

  it('brings the section asked for into view', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const { rerender } = render(<PageView title="Basket" sections={[SECTION]} />);
    expect(scrolled).not.toHaveBeenCalled();
    rerender(<PageView title="Basket" sections={[SECTION]} section="start" />);
    expect(scrolled).toHaveBeenCalledWith({ block: 'start' });
    HTMLElement.prototype.scrollIntoView = before;
  });
});
