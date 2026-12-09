import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider, type MarkdownLink, type TipProps } from '../../primitives/host.tsx';
import { Markdown } from './Markdown.tsx';
import * as stories from './Markdown.stories.tsx';
import { splitBlocks } from './parse.ts';

const HOSTILE = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '[click](javascript:alert(1))',
  '[data](data:text/html,<script>alert(1)</script>)',
  '[file](file:///etc/passwd)',
  '![remote](https://tracker.example.com/pixel.png?leak=secret)',
  '![data](data:image/png;base64,iVBORw0KGgo=)',
  '<a href="https://evil.example.com">raw</a>',
  '&lt;b&gt; &#x3C;script&#x3E;',
  '[unc](\\\\evil.example.com\\share)',
  '[proto](//evil.example.com/x)',
  '[slash](/\\evil.example.com/x)',
].join('\n\n');

const described = (element: HTMLElement) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent)
    .join(' ');

describe('Markdown', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('gives lists their marks itself, so a reset in the app that takes them from every list leaves them here', () => {
    const css = readFileSync(join(import.meta.dirname, 'markdown.css'), 'utf8');
    const rule = (selector: string) =>
      css.slice(css.indexOf(`[data-slot='markdown'] ${selector} {`)).split('}')[0] ?? '';
    expect(css.startsWith('@layer oriel {')).toBe(true);
    expect(rule('ul')).toContain('list-style: disc;');
    expect(rule('ol')).toContain('list-style: decimal;');
    expect(rule(':is(ul, ol)')).toContain('padding-inline-start: 1.5em;');
    render(<Markdown text={'- one\n- two\n\n1. first\n2. second'} />);
    expect(screen.getAllByRole('list')).toHaveLength(2);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it.each(['safe', 'full'] as const)(
    'renders no HTML, script, unsafe link or outside image from hostile input (%s)',
    (profile) => {
      const { container } = render(<Markdown text={HOSTILE} profile={profile} />);
      expect(container.querySelector('script, iframe, [onerror], [onclick]')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
      for (const link of container.querySelectorAll('a')) {
        const href = link.getAttribute('href') ?? '';
        expect(href, href).toMatch(/^(https:\/\/|\/[^/\\]|[^/\\:]+$)/);
        if (href.startsWith('https:'))
          expect([link.target, link.rel]).toEqual(['_blank', 'noopener noreferrer']);
      }
      expect(container.textContent).toContain('<script>alert(1)</script>');
      expect(container.querySelectorAll('[data-slot="markdown-image-blocked"]')).toHaveLength(2);
    },
  );

  it('draws links as text in the safe profile, and through the host in the full one', () => {
    const openLink = vi.fn();
    const { rerender } = render(<Markdown text="See [the rules](https://example.com/rules)." />);
    expect(screen.queryByRole('link')).toBeNull();
    rerender(
      <HostProvider host={{ openLink }}>
        <Markdown text="See [the rules](https://example.com/rules)." profile="full" />
      </HostProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'the rules' }));
    expect(openLink).toHaveBeenCalledWith('https://example.com/rules');
  });

  it('draws a titled link with no target as a term described by its context, in either profile', () => {
    const text = 'The [cart](# "What a shopper keeps between visits") moves with them.';
    for (const profile of ['safe', 'full'] as const) {
      const { unmount } = render(<Markdown text={text} profile={profile} />);
      const term = screen.getByRole('button', { name: 'cart' });
      expect(term.dataset.slot).toBe('markdown-term');
      expect(described(term)).toBe('What a shopper keeps between visits');
      expect(screen.queryByRole('link')).toBeNull();
      unmount();
    }
  });

  it('describes a titled link by its context in the full profile', () => {
    render(
      <Markdown profile="full" text={'See [the rules](https://example.com/rules "Updated in March").'} />,
    );
    expect(described(screen.getByRole('link', { name: 'the rules' }))).toBe('Updated in March');
  });

  it('lets the app draw a link, and falls back to its own when the hook returns nothing', () => {
    const drawLink = vi.fn(({ href, children }: MarkdownLink) =>
      href.startsWith('work:') ? (
        <button type="button" data-href={href}>
          {children}
        </button>
      ) : undefined,
    );
    render(
      <Markdown
        profile="full"
        drawLink={drawLink}
        text={
          'Open [saved carts](work:saved-carts "Its own work") or read [the rules](https://example.com/rules).'
        }
      />,
    );
    expect(screen.getByRole('button', { name: 'saved carts' }).dataset.href).toBe('work:saved-carts');
    expect(screen.getByRole('link', { name: 'the rules' })).toBeTruthy();
    expect(drawLink).toHaveBeenCalledWith(
      expect.objectContaining({ href: 'work:saved-carts', title: 'Its own work' }),
    );
  });

  it('gives the hook every link in the safe profile too, unchecked', () => {
    const seen: string[] = [];
    render(
      <Markdown
        text="[a](javascript:alert(1)) and [b](https://example.com)"
        drawLink={({ href }) => {
          seen.push(href);
          return undefined;
        }}
      />,
    );
    expect(seen).toEqual(['javascript:alert(1)', 'https://example.com']);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('keeps a titled unsafe link a term, never a link', () => {
    render(<Markdown profile="full" text={'[run](javascript:alert(1) "Runs a script")'} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(described(screen.getByRole('button', { name: 'run' }))).toBe('Runs a script');
  });

  it('draws a term from a reference definition with a title', () => {
    render(<Markdown text={'The [cart][c] moves.\n\n[c]: # "What a shopper keeps"'} />);
    expect(described(screen.getByRole('button', { name: 'cart' }))).toBe('What a shopper keeps');
  });

  it('draws text, not a term, when the words or the title are empty', () => {
    const { container } = render(<Markdown text={'[](# "context") and [cart](# " ")'} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelectorAll('[data-slot="markdown-link-text"]')).toHaveLength(2);
  });

  it('draws nothing for a link the hook returns null for, in either profile', () => {
    for (const profile of ['safe', 'full'] as const) {
      const { container, unmount } = render(
        <Markdown profile={profile} text="See [saved carts](work:saved-carts)." drawLink={() => null} />,
      );
      expect(container.textContent).toBe('See .');
      unmount();
    }
  });

  it('describes a term through Oriel when the host draws the tip', () => {
    const Tip = ({ children }: TipProps) => children;
    render(
      <HostProvider host={{ Tip }}>
        <Markdown text={'The [cart](# "What a shopper keeps") moves.'} />
      </HostProvider>,
    );
    expect(described(screen.getByRole('button', { name: 'cart' }))).toBe('What a shopper keeps');
  });

  it('takes the hook from the host, and lets a prop override it', () => {
    const fromHost = ({ children }: MarkdownLink) => <mark>{children}</mark>;
    const bold = ({ children }: MarkdownLink) => <b>{children}</b>;
    const { container, rerender } = render(
      <HostProvider host={{ drawLink: fromHost }}>
        <Markdown text="[saved carts](work:saved-carts)" />
      </HostProvider>,
    );
    expect(container.querySelector('mark')?.textContent).toBe('saved carts');
    rerender(
      <HostProvider host={{ drawLink: fromHost }}>
        <Markdown text="[saved carts](work:saved-carts)" drawLink={bold} />
      </HostProvider>,
    );
    expect(container.querySelector('mark')).toBeNull();
    expect(container.querySelector('b')?.textContent).toBe('saved carts');
  });

  it('loads an image only when the host allows it', () => {
    render(
      <HostProvider host={{ allowImage: (src) => src.startsWith('/figures/') }}>
        <Markdown
          profile="full"
          text={'![Totals](/figures/basket.svg)\n\n![Other](https://example.com/x.png)'}
        />
      </HostProvider>,
    );
    expect(screen.getByRole('img', { name: 'Totals' })).toBeTruthy();
    expect(screen.getByText('Image not loaded: Other')).toBeTruthy();
  });

  it('turns GitHub alerts into notes with their words, in the full profile only', () => {
    const text = '> [!WARNING]\n> This changes every saved basket.';
    const { container, rerender } = render(
      <Markdown text={text} profile="full" words={{ alerts: { warning: 'Careful' } as never }} />,
    );
    expect(
      container
        .querySelector('[data-slot="markdown-alert"][data-tone="warning"]')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim(),
    ).toBe('Careful This changes every saved basket.');
    rerender(<Markdown text={text} profile="safe" />);
    expect(container.querySelector('[data-slot="markdown-alert"]')).toBeNull();
  });

  it('splits settled blocks at blank lines, never inside a code fence', () => {
    expect(splitBlocks('One.\n\nTwo\nlines.\n\n```\na\n\nb\n```\n\nThree')).toEqual([
      'One.',
      'Two\nlines.',
      '```\na\n\nb\n```',
      'Three',
    ]);
    expect(splitBlocks('Open:\n\n```ts\nconst a =')).toEqual(['Open:', '```ts\nconst a =']);
  });
});

describe('blocks that keep their meaning', () => {
  it('keeps a loose list, an indented continuation and a fence with blank lines whole', () => {
    expect(splitBlocks('1. One\n\n2. Two\n\n   More of two.\n\nAfter.')).toEqual([
      '1. One\n\n2. Two\n\n   More of two.',
      'After.',
    ]);
    expect(splitBlocks('- a\n\n  ```\n  x\n\n  y\n  ```\n\nEnd.')).toEqual([
      '- a\n\n  ```\n  x\n\n  y\n  ```',
      'End.',
    ]);
    expect(splitBlocks('```\n```js\n\nstill code\n```\n\nText.')).toEqual([
      '```\n```js\n\nstill code\n```',
      'Text.',
    ]);
  });

  it('resolves a reference link defined in another block, and draws footnotes as quoted text', () => {
    const { container } = render(
      <Markdown
        profile="full"
        text={'See [the rules][r] and a note[^1].\n\n[r]: https://example.com/rules\n\n[^1]: The note.'}
      />,
    );
    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://example.com/rules');
    expect(container.textContent).toContain('[^1]');
    expect(container.querySelector('[id^="user-content"], section')).toBeNull();
  });

  it('takes an alert marker only alone on its line', () => {
    const { container } = render(
      <Markdown profile="full" text={'> [!NOTE] inline text\n\n> [!TIP]\n> Alone.'} />,
    );
    expect(
      [...container.querySelectorAll('[data-slot="markdown-alert"]')].map((alert) =>
        alert.getAttribute('data-tone'),
      ),
    ).toEqual(['tip']);
  });

  it('collects only real link definitions, so nothing repeats after a block', () => {
    const { container } = render(<Markdown profile="full" text={'One[^1].\n\nTwo.\n\n[^1]: The note.'} />);
    expect(container.textContent?.match(/The note\./g)).toHaveLength(1);
    const { container: safe } = render(<Markdown text={'One.\n\n[Note]: remember this thing\n\nTwo.'} />);
    expect(safe.textContent?.match(/remember this thing/g)).toHaveLength(1);
  });

  it('aligns table cells with an attribute, never an inline style', () => {
    const { container } = render(
      <Markdown profile="full" text={'| Item | Price |\n| :-- | --: |\n| Tea | 4 |'} />,
    );
    expect(container.querySelector('td:last-child')?.getAttribute('align')).toBe('right');
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('keeps a loose list whole after a lead-in line', () => {
    expect(splitBlocks('Intro:\n- a\n\n- b\n\nAfter.')).toEqual(['Intro:\n- a\n\n- b', 'After.']);
  });
});
