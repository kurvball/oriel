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
      end: 20,
    });
    expect(targetOf('area%3Apay', pages)).toEqual({ kind: 'page', id: 'area:pay' });
    expect(targetOf('docs/a%20b.md?raw', pages)).toEqual({ kind: 'file', path: 'docs/a b.md' });
    expect(targetOf('../outside.ts', pages)).toBeNull();
    expect(targetOf('./README.md', pages)).toEqual({ kind: 'file', path: 'README.md' });
    expect(targetOf('https://example.com', pages)).toBeNull();
    expect(targetOf('#top', pages)).toBeNull();
    expect(targetOf('/apps/web/total.ts#Lx', pages)).toEqual({ kind: 'file', path: 'apps/web/total.ts' });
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

  it('brings the section asked for into view, and again each time it is asked for', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const { rerender } = render(<PageView title="Basket" sections={[SECTION]} />);
    expect(scrolled).not.toHaveBeenCalled();
    rerender(<PageView title="Basket" sections={[SECTION]} section="start" />);
    expect(scrolled).toHaveBeenCalledWith({ block: 'start' });
    rerender(<PageView title="Basket" sections={[SECTION]} section="start" />);
    expect(scrolled).toHaveBeenCalledTimes(1);
    rerender(<PageView title="Basket" sections={[SECTION]} section="start" request={1} />);
    expect(scrolled).toHaveBeenCalledTimes(2);
    HTMLElement.prototype.scrollIntoView = before;
  });

  it('never lets a link leave the app, and loads no image unless the app allows it', () => {
    const away = {
      id: 'away',
      heading: 'Away',
      blocks: [
        {
          kind: 'text' as const,
          text: 'See [the site](https://example.com), [the top](#top) and ![a chart](https://example.com/a.png).',
        },
      ],
    };
    const { container, rerender } = render(<PageView title="Basket" sections={[away]} />);
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.querySelector('[data-slot="page-view-link-text"]')!.textContent).toBe('the site');
    expect(container.querySelector('img')).toBeNull();
    rerender(<PageView title="Basket" sections={[away]} allowImage={() => true} />);
    expect(container.querySelector('img')).not.toBeNull();
  });

  it('names each group of links by its heading, whatever its id', () => {
    render(
      <PageView
        title="Basket"
        links={[{ id: 'see also', heading: 'See also', pages: [{ id: 'a', name: 'A' }] }]}
      />,
    );
    expect(screen.getByRole('region', { name: 'See also' })).toBeTruthy();
  });

  it('scrolls to a section a link names, and draws other fragments as text', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const about = {
      id: 'about',
      heading: 'About',
      blocks: [
        {
          kind: 'text' as const,
          text: 'See [where to start](#where-to-start), [the start](#start), [line five](#L5) and [admin](#/admin/delete).',
        },
      ],
    };
    const { container } = render(
      <PageView title="Basket" sections={[about, SECTION]} onOpen={() => undefined} />,
    );
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'line five' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'admin' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'where to start' }));
    fireEvent.click(screen.getByRole('button', { name: 'the start' }));
    const target = container.querySelectorAll('[data-slot="page-view-section"]')[1];
    expect(scrolled.mock.contexts).toEqual([target, target]);
    HTMLElement.prototype.scrollIntoView = before;
  });

  it('names sections by their headings as a code host does, repeats included', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const text = (said: string) => [{ kind: 'text' as const, text: said }];
    const sections = [
      {
        id: 'about',
        heading: 'About',
        blocks: text('[a](#a--b) [b](#rules) [c](#rules-1) [d](#rules-2) [e](#gifts) [f](#a-amp-b)'),
      },
      { id: 'amp', heading: 'a & b', blocks: text('x') },
      { id: 'rules', heading: 'Rules', blocks: text('x') },
      { id: 'gifts', heading: 'Rules', blocks: text('x') },
    ];
    const { container } = render(<PageView title="Basket" sections={sections} />);
    const held = [...container.querySelectorAll('[data-slot="page-view-section"]')];
    for (const name of ['d', 'f']) expect(screen.queryByRole('button', { name })).toBeNull();
    for (const name of ['a', 'b', 'c', 'e']) fireEvent.click(screen.getByRole('button', { name }));
    expect(scrolled.mock.contexts).toEqual([held[1], held[2], held[3], held[3]]);
    HTMLElement.prototype.scrollIntoView = before;
  });

  it('keeps its links and the focus on one when the app passes a new onOpen, and opens other links through onOpenLink', () => {
    const away = {
      id: 'away',
      heading: 'Away',
      blocks: [
        {
          kind: 'text' as const,
          text: 'Read [`total.ts`](apps/web/total.ts) or [the site](https://example.com).',
        },
      ],
    };
    const { rerender } = render(
      <PageView title="Basket" sections={[away]} onOpen={() => undefined} onOpenLink={() => undefined} />,
    );
    const link = screen.getByRole('button', { name: 'total.ts' });
    link.focus();
    const onOpen = vi.fn();
    const onOpenLink = vi.fn();
    rerender(<PageView title="Basket" sections={[{ ...away }]} onOpen={onOpen} onOpenLink={onOpenLink} />);
    expect(document.activeElement).toBe(link);
    fireEvent.click(link);
    expect(onOpen).toHaveBeenCalledWith({ kind: 'file', path: 'apps/web/total.ts' });
    fireEvent.click(screen.getByRole('button', { name: 'the site' }));
    expect(onOpenLink).toHaveBeenCalledWith('https://example.com/');
  });

  it('scrolls to a section asked for before the sections arrive, and puts the trail mark in words', () => {
    const scrolled = vi.fn();
    const before = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrolled;
    const trail = [{ label: 'Overview', page: 'overview' }, { label: 'Basket' }];
    const { container, rerender } = render(<PageView title="Basket" trail={trail} section="start" />);
    expect(scrolled).not.toHaveBeenCalled();
    rerender(
      <PageView
        title="Basket"
        trail={trail}
        section="start"
        sections={[SECTION]}
        words={{ trailMark: '/' }}
      />,
    );
    expect(scrolled).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-slot="page-view-trail-mark"]')!.textContent).toBe('/');
    HTMLElement.prototype.scrollIntoView = before;
  });
});
