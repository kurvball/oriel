import type { ReactNode } from 'react';
import type { Attention } from '../../core/index.ts';
import type { MenuItem } from '../../primitives/host.tsx';
import { MoreMark } from '../../primitives/icons.tsx';
import { OrielCard, OrielMenu, OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';
import { ATTENTION_MARK_WORDS, AttentionMark } from '../attention-mark/index.ts';

export interface WorkLinkSpoken {
  name: string;
  title: string;
  attention?: string;
  stands?: string;
}

export interface WorkLinkWords {
  label: (row: WorkLinkSpoken) => string;
  finished: string;
  more: (title: string) => string;
}

export const WORK_LINK_WORDS: WorkLinkWords = {
  label: ({ name, title, attention, stands }) =>
    [title.includes(name) ? title : `${name}, ${title}`, [attention, stands].filter(Boolean).join(': ')]
      .filter(Boolean)
      .join('. '),
  finished: 'Done',
  more: (title) => `More for ${title}`,
};

export interface WorkLinkProps {
  name: string;
  title?: string;
  attention?: Attention;
  line?: string;
  reason?: string;
  finished?: boolean;
  current?: boolean;
  onOpen?: () => void;
  card?: ReactNode;
  actions?: MenuItem[];
  words?: Partial<WorkLinkWords>;
}

export function WorkLink({
  name,
  title = name,
  attention = 'none',
  line,
  reason,
  finished = false,
  current = false,
  onOpen,
  card,
  actions,
  words,
}: WorkLinkProps) {
  const said = useWords('WorkLink', WORK_LINK_WORDS, words);
  const marks = useWords('AttentionMark', ATTENTION_MARK_WORDS);
  const spoken = attention === 'none' ? undefined : marks.attention[attention];
  const stands = line || reason || (finished ? said.finished : undefined);
  const label = said.label({ name, title, attention: spoken, stands });
  const opener = (
    <button
      type="button"
      data-slot="work-link-open"
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      onClick={current ? undefined : onOpen}
    >
      <span data-slot="work-link-mark">
        <AttentionMark attention={attention} />
      </span>
      <span data-slot="work-link-name">{name}</span>
      {line && (
        <span data-slot="work-link-line" data-line={attention === 'needs' ? 'ask' : 'news'}>
          {line}
        </span>
      )}
    </button>
  );
  return (
    <div
      data-slot="work-link"
      data-attention={attention}
      data-current={current || undefined}
      data-finished={finished || undefined}
    >
      {card ? <OrielCard content={card}>{opener}</OrielCard> : opener}
      {actions && actions.length > 0 && (
        <span data-slot="work-link-more">
          <OrielMenu
            align="start"
            trigger={
              <OrielTip content={said.more(title)}>
                <button type="button" data-slot="work-link-more-button" aria-label={said.more(title)}>
                  <MoreMark />
                </button>
              </OrielTip>
            }
            groups={[{ items: actions }]}
          />
        </span>
      )}
    </div>
  );
}
