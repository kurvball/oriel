import {
  cloneElement,
  useId,
  useState,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  useHost,
  type ButtonProps,
  type CardProps,
  type MenuGroup,
  type MenuProps,
  type TipLook,
  type TipProps,
  type TriggerProps,
} from './host.tsx';
import { useEscape } from './useEscape.ts';

type Look = TipLook | 'card';

type Props = Record<string, unknown>;
type Handler = (...args: unknown[]) => void;

function assign(ref: unknown, node: unknown): void {
  if (typeof ref === 'function') ref(node);
  else if (ref && typeof ref === 'object') (ref as { current: unknown }).current = node;
}

function joined(own: object, given: object): TriggerProps {
  const out: Props = { ...given };
  for (const [key, value] of Object.entries(given)) {
    const mine = (own as Props)[key];
    if (mine === undefined || mine === null || value === undefined) continue;
    if (/^on[A-Z]/.test(key) && typeof mine === 'function' && typeof value === 'function') {
      out[key] = (...args: unknown[]) => {
        (mine as Handler)(...args);
        (value as Handler)(...args);
      };
    } else if (key === 'className' || key === 'aria-describedby') {
      out[key] = `${String(mine)} ${String(value)}`;
    } else if (key === 'ref') {
      out[key] = (node: unknown) => {
        assign(mine, node);
        assign(value, node);
      };
    }
  }
  return out as TriggerProps;
}

interface NativePopupProps {
  content: ReactNode;
  children: ReactElement<TriggerProps>;
  look: Look;
  side: string;
}

function NativePopup({ content, children, look, side }: NativePopupProps) {
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEscape((hovered || focused) && !dismissed, () => setDismissed(true));
  const describes = look === 'note';
  const control = describes
    ? cloneElement(children, joined(children.props, { 'aria-describedby': id }))
    : children;
  return (
    <span
      data-oriel-tip-anchor=""
      data-look={look}
      data-side={side}
      onMouseEnter={() => {
        setHovered(true);
        setDismissed(false);
      }}
      onMouseLeave={() => {
        setHovered(false);
        if (!focused) setDismissed(false);
      }}
      onFocus={() => setFocused(true)}
      onBlur={(event: FocusEvent<HTMLElement>) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
        if (!hovered) setDismissed(false);
      }}
    >
      {control}
      <span
        role={describes ? 'tooltip' : undefined}
        aria-hidden={describes ? undefined : true}
        id={id}
        data-oriel-tip={look}
        data-side={side}
        data-dismissed={dismissed || undefined}
      >
        {content}
      </span>
    </span>
  );
}

export function NativeTip({ content, children, look, side }: TipProps) {
  return (
    <NativePopup content={content} look={look} side={side}>
      {children}
    </NativePopup>
  );
}

export function NativeCard({ content, children, side }: CardProps) {
  return (
    <NativePopup content={content} look="card" side={side}>
      {children}
    </NativePopup>
  );
}

export function NativeMenu({ trigger, groups, align, side }: MenuProps) {
  const id = useId();
  return (
    <>
      {cloneElement(trigger, { popoverTarget: id })}
      <div
        id={id}
        popover="auto"
        data-oriel-menu=""
        data-align={align}
        data-side={side}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (!(next instanceof Element)) return;
          if (event.currentTarget.contains(next) || next.getAttribute('popovertarget') === id) return;
          event.currentTarget.hidePopover?.();
        }}
      >
        {groups.map((group, groupAt) => (
          <div key={groupAt} role="group" aria-label={group.label} data-oriel-menu-group="">
            {group.label && (
              <span data-oriel-menu-heading="" aria-hidden="true">
                {group.label}
              </span>
            )}
            {group.items.map((item, itemAt) => {
              const unavailable = item.unavailable !== undefined;
              const labelId = `${id}-${groupAt}-${itemAt}`;
              const reasonId = `${labelId}-reason`;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-oriel-menu-item=""
                  aria-labelledby={labelId}
                  aria-describedby={item.unavailable ? reasonId : undefined}
                  aria-disabled={unavailable || undefined}
                  popoverTarget={unavailable ? undefined : id}
                  popoverTargetAction={unavailable ? undefined : 'hide'}
                  onClick={unavailable ? undefined : item.onSelect}
                >
                  {item.icon && (
                    <span data-oriel-menu-icon="" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span data-oriel-menu-label="">
                    <span id={labelId}>{item.label}</span>
                    {item.unavailable && (
                      <span id={reasonId} data-oriel-reason="">
                        {item.unavailable}
                      </span>
                    )}
                  </span>
                  {item.keys && <kbd data-oriel-menu-keys="">{item.keys}</kbd>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}

type Forwarded = Omit<ButtonProps, 'content' | 'children'> & { ref?: Ref<HTMLElement> };

export interface OrielTipProps extends Forwarded {
  content: ReactNode;
  children: ReactElement<TriggerProps>;
  look?: TipLook;
  side?: TipProps['side'];
}

export function OrielTip({ content, children, look = 'label', side = 'top', ...forwarded }: OrielTipProps) {
  const { Tip } = useHost();
  const id = useId();
  const control = cloneElement(children, joined(children.props, forwarded));
  if (!Tip) {
    return (
      <NativeTip content={content} look={look} side={side}>
        {control}
      </NativeTip>
    );
  }
  if (look === 'label') {
    return (
      <Tip content={content} look={look} side={side}>
        {control}
      </Tip>
    );
  }
  return (
    <>
      <Tip content={content} look={look} side={side}>
        {cloneElement(control, joined(control.props, { 'aria-describedby': id }))}
      </Tip>
      <span id={id} hidden>
        {content}
      </span>
    </>
  );
}

export interface OrielCardProps extends Forwarded {
  content: ReactNode;
  children: ReactElement<TriggerProps>;
  side?: CardProps['side'];
}

export function OrielCard({ content, children, side = 'inline-end', ...forwarded }: OrielCardProps) {
  const { Card } = useHost();
  const Shown = Card ?? NativeCard;
  return (
    <Shown content={content} side={side}>
      {cloneElement(children, joined(children.props, forwarded))}
    </Shown>
  );
}

export interface OrielMenuProps {
  trigger: ReactElement<ButtonProps>;
  groups: MenuGroup[];
  align?: MenuProps['align'];
  side?: MenuProps['side'];
}

export function OrielMenu({ trigger, groups, align = 'end', side = 'bottom' }: OrielMenuProps) {
  const { Menu } = useHost();
  const Shown = Menu ?? NativeMenu;
  const shown = groups.filter((group) => group.items.length > 0);
  if (shown.length === 0) return null;
  return <Shown trigger={trigger} groups={shown} align={align} side={side} />;
}
