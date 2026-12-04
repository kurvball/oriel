import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider } from '../../primitives/host.tsx';
import { CodeBlock } from './CodeBlock.tsx';
import * as stories from './CodeBlock.stories.tsx';

describe('CodeBlock', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('copies through the host, says so, then goes back', async () => {
    vi.useFakeTimers();
    const copy = vi.fn(() => Promise.resolve());
    render(
      <HostProvider host={{ copy }}>
        <CodeBlock code="pnpm test" language="sh" />
      </HostProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })));
    expect(copy).toHaveBeenCalledWith('pnpm test');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
    vi.useRealTimers();
  });

  it('colours code with the host’s highlighter, by class, and keeps the text', async () => {
    const highlighter = vi.fn(() => ({
      lines: [[{ text: 'const', token: 'token-keyword' }, { text: ' a = 1' }]],
    }));
    const { container } = render(
      <HostProvider host={{ highlighter }}>
        <CodeBlock code="const a = 1" language="ts" />
      </HostProvider>,
    );
    await screen.findByText('const');
    expect(container.querySelector('.oriel-code-token-keyword')?.textContent).toBe('const');
    expect(container.querySelector('pre [style], figcaption [style]')).toBeNull();
    expect(screen.getByRole('region', { name: 'ts code' }).textContent).toBe('const a = 1');
  });
});
