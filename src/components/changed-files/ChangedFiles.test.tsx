import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { ChangedFiles, type ChangedFile } from './ChangedFiles.tsx';
import * as stories from './ChangedFiles.stories.tsx';

const files: ChangedFile[] = [
  {
    path: 'src/total.ts',
    change: 'changed',
    where: 'shop',
    why: ['Takes the coupon off', 'Rounds down'],
    base: 'a\nb',
    head: 'a\nc',
  },
  { path: 'src/coupon.ts', change: 'renamed', from: 'lib/coupon.ts', base: 'x', head: 'x' },
  { path: 'logo.png', change: 'added', binary: true },
  { id: 'lock', path: 'pnpm-lock.yaml', change: 'changed', large: true },
];

describe('ChangedFiles', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('names each file with its change, where it came from, why it changed and where it lives', () => {
    render(<ChangedFiles files={files} />);
    const list = screen.getByRole('list', { name: 'Changed files' });
    const [total, coupon] = within(list).getAllByRole('button');
    expect(total?.textContent).toBe('src/total.ts, Takes the coupon off · Rounds down Changed shop');
    expect(coupon?.querySelector('[data-slot="changed-files-from"]')?.textContent).toBe('from lib/coupon.ts');
    expect(coupon?.querySelector('[data-slot="changed-files-change"]')?.textContent).toBe('Renamed');
  });

  it('opens a file onto its diff, and says when a file isn’t text or is too long to show', () => {
    const onOpenChange = vi.fn();
    const { container } = render(<ChangedFiles files={files} onOpenChange={onOpenChange} />);
    const total = screen.getByRole('button', { name: /src\/total\.ts/ });
    expect(total.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('[data-slot="text-diff"]')).toBeNull();
    fireEvent.click(total);
    expect(onOpenChange).toHaveBeenLastCalledWith(['src/total.ts']);
    expect(total.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('group', { name: 'Changes by line' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'The lines of src/total.ts' }).tabIndex).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: /logo\.png/ }));
    expect(screen.getByText('It isn’t text, so there’s no diff to show.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /pnpm-lock\.yaml/ }));
    expect(onOpenChange).toHaveBeenLastCalledWith(['src/total.ts', 'logo.png', 'lock']);
    expect(screen.getByText('It’s too long to show here.')).toBeTruthy();
    fireEvent.click(total);
    expect(total.getAttribute('aria-expanded')).toBe('false');
  });

  it('leaves opening to an app that keeps which files are open', () => {
    const onOpenChange = vi.fn();
    render(<ChangedFiles files={files} open={['lock']} onOpenChange={onOpenChange} />);
    const total = screen.getByRole('button', { name: /src\/total\.ts/ });
    fireEvent.click(total);
    expect(onOpenChange).toHaveBeenLastCalledWith(['lock', 'src/total.ts']);
    expect(total.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: /pnpm-lock\.yaml/ }).getAttribute('aria-expanded')).toBe(
      'true',
    );
  });

  it('keeps files with the same path apart when they have no id', () => {
    const onOpenChange = vi.fn();
    const twice: ChangedFile[] = [
      { path: 'a.ts', change: 'changed', base: 'a', head: 'b' },
      { path: 'a.ts', change: 'changed', base: 'c', head: 'd' },
    ];
    render(<ChangedFiles files={twice} onOpenChange={onOpenChange} />);
    const [first, second] = screen.getAllByRole('button', { name: /a\.ts/ });
    fireEvent.click(second!);
    expect(onOpenChange).toHaveBeenLastCalledWith(['a.ts#2']);
    expect(first?.getAttribute('aria-expanded')).toBe('false');
    expect(second?.getAttribute('aria-expanded')).toBe('true');
  });

  it('says when no file changed', () => {
    render(<ChangedFiles files={[]} words={{ empty: 'Nothing yet.' }} />);
    expect(screen.getByText('Nothing yet.')).toBeTruthy();
  });
});
