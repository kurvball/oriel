import { memo, useRef, useState, type ReactNode } from 'react';
import type { Turn as TurnData } from '../../core/index.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useFollow } from '../../primitives/useFollow.ts';
import type { MarkdownProfile } from '../markdown/index.ts';
import { Turn } from '../turn/index.ts';
import { useWords } from '../../primitives/words.tsx';
import { HIDDEN } from '../../primitives/hidden.ts';

const TurnOnce = memo(Turn);

export interface ThreadWords {
  label: string;
  empty: string;
  jump: string;
  said: (speaker: string, text: string) => string;
}

export const THREAD_WORDS: ThreadWords = {
  label: 'Conversation',
  empty: 'No messages yet.',
  jump: 'Jump to latest',
  said: (speaker, text) => `${speaker}: ${text.length > 600 ? `${text.slice(0, 599)}…` : text}`,
};

export interface ThreadProps {
  turns: TurnData[];
  following?: boolean;
  depth?: 'full' | 'quiet';
  markdown?: MarkdownProfile | false;
  paced?: boolean;
  now?: number;
  onStop?: () => void;
  renderTurn?: (turn: TurnData) => ReactNode;
  children?: ReactNode;
  words?: Partial<ThreadWords>;
}

export function Thread(props: ThreadProps) {
  const { turns, depth, markdown, paced, now, onStop, renderTurn, children, words } = props;
  const said = useWords('Thread', THREAD_WORDS, words);
  const ref = useRef<HTMLDivElement>(null);
  const { following, jump } = useFollow(ref, props.following);
  const [before] = useState(
    () => new Set(turns.filter((turn) => turn.state !== 'streaming').map((turn) => turn.id)),
  );
  const settled = turns.findLast(
    (turn) =>
      turn.state !== 'streaming' &&
      !before.has(turn.id) &&
      turn.text !== '' &&
      turn.speaker.kind !== 'person',
  );
  return (
    <section data-slot="thread" data-following={following}>
      <div data-slot="thread-log" role="log" aria-live="off" aria-label={said.label} ref={ref} tabIndex={0}>
        {turns.length === 0 && <p data-slot="thread-empty">{said.empty}</p>}
        {turns.map((turn) =>
          renderTurn ? (
            <div key={turn.id} data-slot="thread-item">
              {renderTurn(turn)}
            </div>
          ) : (
            <TurnOnce
              key={turn.id}
              turn={turn}
              depth={depth}
              markdown={markdown}
              paced={paced}
              now={now}
              onStop={turn.state === 'streaming' ? onStop : undefined}
            />
          ),
        )}
        {children}
      </div>
      <div data-slot="thread-announce" style={HIDDEN} role="status">
        {settled ? said.said(settled.speaker.name, settled.text) : ''}
      </div>
      {!following && (
        <OrielButton
          slot="thread-jump"
          look="primary"
          onClick={() => {
            jump();
            ref.current?.focus();
          }}
        >
          {said.jump}
        </OrielButton>
      )}
    </section>
  );
}
