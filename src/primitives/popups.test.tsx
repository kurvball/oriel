import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HostProvider, type CardProps, type MenuProps, type TipProps } from './host.tsx';
import { OrielCard, OrielMenu, OrielTip } from './popups.tsx';

describe('OrielTip', () => {
  it('labels a control once, and describes it with a note beside what it already says', () => {
    render(
      <>
        <OrielTip content="Archive">
          <button type="button" aria-label="Archive" />
        </OrielTip>
        <span id="reason">Merged only</span>
        <OrielTip content="Merged pull requests leave the list" look="note">
          <button type="button" aria-describedby="reason">
            Archive all
          </button>
        </OrielTip>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Archive' }).getAttribute('aria-describedby')).toBeNull();
    const note = screen.getByRole('button', { name: 'Archive all' });
    const [first, second] = note.getAttribute('aria-describedby')!.split(' ');
    expect(first).toBe('reason');
    expect(document.getElementById(second!)?.textContent).toBe('Merged pull requests leave the list');
  });

  it('keeps the control’s own handlers, and hides on Escape until the pointer and focus leave', () => {
    const onFocus = vi.fn();
    const { container } = render(
      <OrielTip content="Pin to the top" look="note">
        <button type="button" onFocus={onFocus}>
          Pin
        </button>
      </OrielTip>,
    );
    const tip = container.querySelector('[data-oriel-tip]')!;
    const button = screen.getByRole('button');
    fireEvent.mouseEnter(button);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tip.hasAttribute('data-dismissed')).toBe(true);
    fireEvent.focus(button);
    expect(onFocus).toHaveBeenCalledTimes(1);
    fireEvent.mouseLeave(button);
    expect(tip.hasAttribute('data-dismissed')).toBe(true);
    fireEvent.blur(button);
    expect(tip.hasAttribute('data-dismissed')).toBe(false);
  });

  it("hands the host's tip the control, and keeps a note's description in Oriel", () => {
    const Tip = vi.fn(({ content, children }: TipProps) => (
      <span data-host-tip="">
        {children}
        {content}
      </span>
    ));
    const html = renderToStaticMarkup(
      <HostProvider host={{ Tip }}>
        <OrielTip content="Copies the whole answer" look="note" side="inline-end">
          <button type="button">Copy</button>
        </OrielTip>
      </HostProvider>,
    );
    expect(html).toContain('data-host-tip');
    expect(html).not.toContain('data-oriel-tip');
    expect(html).toMatch(
      /aria-describedby="([^"]+)".*<span id="\1" hidden="">Copies the whole answer<\/span>/,
    );
    expect(Tip.mock.calls[0]![0]).toMatchObject({ look: 'note', side: 'inline-end' });
  });
});

describe('OrielCard', () => {
  it('shows a card beside the control, silent, or the host’s own', () => {
    const { container } = render(
      <OrielCard content={<span>Saved carts across devices</span>}>
        <button type="button">Saved carts</button>
      </OrielCard>,
    );
    const card = container.querySelector('[data-oriel-tip="card"]')!;
    expect(card.getAttribute('aria-hidden')).toBe('true');
    expect(card.getAttribute('data-side')).toBe('inline-end');
    const Card = vi.fn(({ children }: CardProps) => <span data-host-card="">{children}</span>);
    const html = renderToStaticMarkup(
      <HostProvider host={{ Card }}>
        <OrielCard content="Saved carts across devices">
          <a href="#carts">Saved carts</a>
        </OrielCard>
      </HostProvider>,
    );
    expect(html).toContain('data-host-card');
  });
});

describe('OrielMenu', () => {
  const groups = (onSelect: () => void) => [
    { items: [{ id: 'pin', label: 'Pin to the top', keys: '⌘P', onSelect }] },
    {
      label: 'Tidy',
      items: [{ id: 'archive', label: 'Archive', unavailable: 'Once it’s merged', onSelect }],
    },
    { items: [] },
  ];

  it('opens from its trigger in the popover layer, a group to each line', () => {
    const { container } = render(
      <OrielMenu trigger={<button type="button">More</button>} groups={groups(() => {})} />,
    );
    const menu = container.querySelector('[data-oriel-menu]')!;
    expect(menu.getAttribute('popover')).toBe('auto');
    expect(screen.getByRole('button', { name: 'More' }).getAttribute('popovertarget')).toBe(menu.id);
    expect(screen.getAllByRole('group', { hidden: true })).toHaveLength(2);
    expect(screen.getByRole('group', { name: 'Tidy', hidden: true })).toBeTruthy();
  });

  it('runs an item, and keeps an unavailable one in place with its reason', () => {
    const onSelect = vi.fn();
    render(<OrielMenu trigger={<button type="button">More</button>} groups={groups(onSelect)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pin to the top', hidden: true }));
    const archive = screen.getByRole('button', { name: 'Archive', hidden: true });
    expect(archive.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(archive.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Once it’s merged',
    );
    fireEvent.click(archive);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('draws nothing when every group is empty', () => {
    const { container } = render(
      <OrielMenu trigger={<button type="button">More</button>} groups={[{ items: [] }]} />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('shares its trigger with a tip', () => {
    render(
      <OrielMenu
        trigger={
          <OrielTip content="More actions">
            <button type="button" aria-label="More actions" />
          </OrielTip>
        }
        groups={groups(() => {})}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'More actions' });
    expect(trigger.getAttribute('popovertarget')).toBeTruthy();
  });

  it('merges what a host sets on a tip with what the control sets itself', () => {
    const own = vi.fn();
    const given = vi.fn();
    const refs: unknown[] = [];
    render(
      <OrielTip
        content="More actions"
        onClick={given}
        className="host"
        ref={(node: HTMLElement | null) => void refs.push(node)}
      >
        <button
          type="button"
          aria-label="More actions"
          onClick={own}
          className="own"
          ref={(node: HTMLButtonElement | null) => void refs.push(node)}
        />
      </OrielTip>,
    );
    const button = screen.getByRole('button', { name: 'More actions' });
    fireEvent.click(button);
    expect(own).toHaveBeenCalledTimes(1);
    expect(given).toHaveBeenCalledTimes(1);
    expect(button.className).toBe('own host');
    expect(refs.filter((node) => node === button)).toHaveLength(2);
  });

  it("uses the host's menu when it has one", () => {
    const Menu = vi.fn((props: MenuProps) => <div data-host-menu="">{props.trigger}</div>);
    const html = renderToStaticMarkup(
      <HostProvider host={{ Menu }}>
        <OrielMenu trigger={<button type="button">More</button>} groups={groups(() => {})} side="top" />
      </HostProvider>,
    );
    expect(html).toContain('data-host-menu');
    expect(Menu.mock.calls[0]![0]).toMatchObject({ align: 'end', side: 'top' });
    expect(Menu.mock.calls[0]![0].groups).toHaveLength(2);
  });
});
