import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { AttachmentChip } from './AttachmentChip.tsx';
import * as stories from './AttachmentChip.stories.tsx';

describe('AttachmentChip', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says its kind, name, size and progress, and removes by name', () => {
    const onRemove = vi.fn();
    render(
      <AttachmentChip name="coupons.csv" size={2048} state="uploading" progress={0.42} onRemove={onRemove} />,
    );
    expect(screen.getByText('File')).toBeTruthy();
    expect(screen.getByText('2 KB')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Uploading, 42%' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove coupons.csv' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it('shows no image from another origin', () => {
    const { container } = render(
      <AttachmentChip name="x.png" kind="image" src="https://example.com/x.png" />,
    );
    expect(container.querySelector('img')).toBeNull();
  });
});
