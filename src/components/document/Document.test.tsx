import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DOC } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider } from '../../primitives/host.tsx';
import { Document, markdownOf } from './Document.tsx';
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
    expect(copy).toHaveBeenCalledWith(markdownOf(DOC));
    expect(markdownOf(DOC).startsWith("# Release 2.4\n\n## What's new\n\nGift messages")).toBe(true);
  });
});
