import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider } from '../../primitives/host.tsx';
import { FileList } from './FileList.tsx';
import * as stories from './FileList.stories.tsx';

describe('FileList', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('opens a file through the host, but never one that was removed', () => {
    const openFile = vi.fn();
    render(
      <HostProvider host={{ openFile }}>
        <FileList
          files={[
            { path: 'a/b.ts', change: 'changed' },
            { path: 'a/gone.ts', change: 'removed' },
          ]}
        />
      </HostProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open a/b.ts' }));
    expect(openFile).toHaveBeenCalledWith('a/b.ts');
    expect(screen.queryByRole('button', { name: 'Open a/gone.ts' })).toBeNull();
    expect(screen.getAllByRole('listitem')[1]?.textContent).toBe('Removed a/gone.ts');
  });
});
