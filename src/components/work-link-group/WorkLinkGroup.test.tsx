import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { WorkLink } from '../work-link/index.ts';
import { WorkLinkGroup } from './WorkLinkGroup.tsx';
import * as stories from './WorkLinkGroup.stories.tsx';

describe('WorkLinkGroup', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says what most needs the person while closed, and shows its links when opened', () => {
    const onOpenChange = vi.fn();
    render(
      <WorkLinkGroup label="Shop" attention="needs" onOpenChange={onOpenChange}>
        <WorkLink name="Saved carts" attention="needs" />
      </WorkLinkGroup>,
    );
    const toggle = screen.getByRole('button', { name: 'Shop. Needs you' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listitem')).toBeNull();
    fireEvent.click(toggle);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Shop' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('keeps a link in place when the app reorders them', () => {
    const links = [<WorkLink key="a" name="Saved carts" />, <WorkLink key="b" name="Search filters" />];
    const { rerender } = render(
      <WorkLinkGroup label="Shop" defaultOpen>
        {links}
      </WorkLinkGroup>,
    );
    const carts = screen.getByRole('button', { name: 'Saved carts' });
    rerender(
      <WorkLinkGroup label="Shop" defaultOpen>
        {links.toReversed()}
      </WorkLinkGroup>,
    );
    expect(screen.getByRole('button', { name: 'Saved carts' })).toBe(carts);
  });

  it('stays as the app holds it', () => {
    render(
      <WorkLinkGroup label="Shop" open={false}>
        <WorkLink name="Saved carts" />
      </WorkLinkGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Shop' }));
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
