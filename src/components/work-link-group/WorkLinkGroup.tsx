import { Children, isValidElement, useId, useState, type ReactNode } from 'react';
import type { Attention } from '../../core/index.ts';
import type { MenuItem } from '../../primitives/host.tsx';
import { ChevronMark, MoreMark } from '../../primitives/icons.tsx';
import { OrielMenu, OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';
import { ATTENTION_MARK_WORDS, AttentionMark } from '../attention-mark/index.ts';

export interface WorkLinkGroupWords {
  closed: (label: string, attention: string) => string;
  more: (label: string) => string;
}

export const WORK_LINK_GROUP_WORDS: WorkLinkGroupWords = {
  closed: (label, attention) => `${label}. ${attention}`,
  more: (label) => `More for ${label}`,
};

export interface WorkLinkGroupProps {
  label: string;
  attention?: Attention;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  actions?: MenuItem[];
  children?: ReactNode;
  words?: Partial<WorkLinkGroupWords>;
}

export function WorkLinkGroup({
  label,
  attention = 'none',
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  actions,
  children,
  words,
}: WorkLinkGroupProps) {
  const said = useWords('WorkLinkGroup', WORK_LINK_GROUP_WORDS, words);
  const marks = useWords('AttentionMark', ATTENTION_MARK_WORDS);
  const [chosen, setChosen] = useState(defaultOpen);
  const open = controlled ?? chosen;
  const listId = useId();
  const shown = !open && attention !== 'none' ? attention : 'none';
  const toggle = () => {
    if (controlled === undefined) setChosen(!open);
    onOpenChange?.(!open);
  };
  return (
    <div data-slot="work-link-group" data-open={open || undefined}>
      <div data-slot="work-link-group-head">
        <button
          type="button"
          data-slot="work-link-group-toggle"
          aria-label={shown === 'none' ? undefined : said.closed(label, marks.attention[shown])}
          aria-expanded={open}
          aria-controls={listId}
          onClick={toggle}
        >
          <ChevronMark />
          <span data-slot="work-link-group-label">{label}</span>
          <AttentionMark attention={shown} />
        </button>
        {actions && actions.length > 0 && (
          <span data-slot="work-link-group-more">
            <OrielMenu
              align="start"
              trigger={
                <OrielTip content={said.more(label)}>
                  <button type="button" data-slot="work-link-group-more-button" aria-label={said.more(label)}>
                    <MoreMark />
                  </button>
                </OrielTip>
              }
              groups={[{ items: actions }]}
            />
          </span>
        )}
      </div>
      <ul id={listId} data-slot="work-link-group-rows" hidden={!open}>
        {Children.toArray(children).map((child, at) => (
          <li
            key={isValidElement(child) && child.key !== null ? child.key : at}
            data-slot="work-link-group-row"
          >
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}
