import type { ReactNode } from 'react';
import type { Attention } from '../../core/index.ts';
import type { MenuItem } from '../../primitives/host.tsx';
import { MoreMark } from '../../primitives/icons.tsx';
import { OrielCard, OrielMenu, OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';
import { ATTENTION_MARK_WORDS, AttentionMark, type WorkKind } from '../attention-mark/index.ts';

export interface WorkLinkSpoken {
  name: string;
  line?: string;
  kind?: string;
  attention?: string;
  reason?: string;
  title?: string;
}

export interface WorkLinkWords {
  label: (row: WorkLinkSpoken) => string;
  finished: string;
  more: (title: string) => string;
}

export const WORK_LINK_WORDS: WorkLinkWords = {
  label: ({ name, line, kind, attention, reason, title }) =>
    [line ? `${name}: ${line}` : name, kind, attention, reason, title].filter(Boolean).join('. '),
  finished: 'Done',
  more: (title) => `More for ${title}`,
};

export interface WorkLinkProps {
  name: string;
  title?: string;
  attention?: Attention;
  kind?: WorkKind;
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
  kind,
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
  const label = said.label({
    name,
    line,
    kind: kind === undefined ? undefined : marks.kinds[kind],
    attention: spoken,
    reason: line ? undefined : reason || (finished ? said.finished : undefined),
    title: title === name ? undefined : title,
  });
  const opener = (
    <button
      type="button"
      data-slot="work-link-open"
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      onClick={current ? undefined : onOpen}
    >
      <span data-slot="work-link-mark">
        <AttentionMark attention={attention} kind={kind} />
      </span>
      <span data-slot="work-link-name">{name}</span>
      {line && ' '}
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
      data-kind={kind}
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
