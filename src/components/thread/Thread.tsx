import { memo, useRef, type ReactNode } from 'react';
import type { Turn as TurnData } from '../../core/index.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useFollow } from '../../primitives/useFollow.ts';
import type { MarkdownProfile } from '../markdown/index.ts';
import { Turn } from '../turn/index.ts';

const TurnOnce = memo(Turn);

export interface ThreadWords {
  label: string;
  empty: string;
  jump: string;
}

export const THREAD_WORDS: ThreadWords = {
  label: 'Conversation',
  empty: 'No messages yet.',
  jump: 'Jump to latest',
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
  const said = { ...THREAD_WORDS, ...words };
  const ref = useRef<HTMLDivElement>(null);
  const { following, jump } = useFollow(ref, props.following);
  return (
    <section data-slot="thread" data-following={following}>
      <div data-slot="thread-log" role="log" aria-label={said.label} ref={ref} tabIndex={0}>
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
      {!following && (
        <OrielButton slot="thread-jump" look="primary" onClick={jump}>
          {said.jump}
        </OrielButton>
      )}
    </section>
  );
}
