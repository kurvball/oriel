import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider } from '../../primitives/host.tsx';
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

describe('Markdown', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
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
