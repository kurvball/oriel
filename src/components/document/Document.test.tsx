import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DOC } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider } from '../../primitives/host.tsx';
import { markdownFromDoc } from '../../core/index.ts';
import { Document } from './Document.tsx';
import * as stories from './Document.stories.tsx';

describe('Document', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is an article named by its title, its sections headed one level down, and copies as Markdown', async () => {
    const copy = vi.fn(() => Promise.resolve());
    render(
      <HostProvider host={{ copy }}>
        <Document doc={DOC} />
      </HostProvider>,
    );
    expect(screen.getByRole('article', { name: 'Release 2.4' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "What's new",
      'Fixed',
      'What changed in the code',
    ]);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })));
    expect(copy).toHaveBeenCalledWith(markdownFromDoc(DOC));
    expect(markdownFromDoc(DOC).startsWith("# Release 2.4\n\n## What's new\n\nGift messages")).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('Copied');
  });

  it('copies every block, and opens the run a quote came from', () => {
    const onOpenRun = vi.fn();
    const doc = {
      id: 'd',
      title: 'Findings',
      sections: [
        {
          id: 's',
          heading: 'The answer',
          blocks: [
            { kind: 'callout' as const, tone: 'warning' as const, text: 'Saved baskets keep old totals.' },
            { kind: 'quote' as const, text: 'Never retries.', source: 'Read the invoice', run: 'invoice' },
            { kind: 'code' as const, code: 'a ``` b', language: 'ts' },
            { kind: 'files' as const, files: [{ path: 'apps/web/total.ts', change: 'changed' as const }] },
            { kind: 'figure' as const, alt: 'Totals', src: '/figures/totals.svg', caption: 'Three baskets.' },
          ],
        },
      ],
    };
    expect(markdownFromDoc(doc)).toBe(
      [
        '# Findings',
        '## The answer',
        '> [!WARNING]\n> Saved baskets keep old totals.',
        '> Never retries.\n>\n> — Read the invoice',
        '````ts\na ``` b\n````',
        '- changed: `apps/web/total.ts`',
        '![Totals](/figures/totals.svg)\n\n*Three baskets.*',
      ].join('\n\n'),
    );
    render(<Document doc={doc} onOpenRun={onOpenRun} />);
    fireEvent.click(screen.getByRole('button', { name: /Read the invoice/ }));
    expect(onOpenRun).toHaveBeenCalledWith('invoice');
  });
});
