import { Fragment, memo, useRef, useState, type ReactNode } from 'react';
import type { Turn as TurnData } from '../../core/index.ts';
import { dateLineOf, dayBeforeKeyOf, dayKeyOf, type ClockZone } from '../../primitives/clock.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useFollow } from '../../primitives/useFollow.ts';
import { useNow } from '../../primitives/useNow.ts';
import type { MarkdownProfile } from '../markdown/index.ts';
import { Turn, type TurnLook } from '../turn/index.ts';
import { useWords } from '../../primitives/words.tsx';

const TurnOnce = memo(Turn);

export interface ThreadWords {
  label: string;
  empty: string;
  jump: string;
  said: (speaker: string, text: string) => string;
  today: string;
  yesterday: string;
  day: (at: string, now: number, zone: ClockZone) => string;
}

export const THREAD_WORDS: ThreadWords = {
  label: 'Conversation',
  empty: 'No messages yet.',
  jump: 'Jump to latest',
  said: (speaker, text) => `${speaker}: ${text.length > 600 ? `${text.slice(0, 599)}…` : text}`,
  today: 'Today',
  yesterday: 'Yesterday',
  day: dateLineOf,
};

const MINUTE = 60_000;

function daysOf(turns: TurnData[], now: number, zone: ClockZone, words: ThreadWords): Map<string, string> {
  const keys = turns.map((turn) => dayKeyOf(turn.started, zone));
  const days = new Set(keys.filter((key) => key !== undefined));
  const today = dayKeyOf(now, zone);
  const lines = new Map<string, string>();
  if (days.size === 0 || (days.size === 1 && today !== undefined && days.has(today))) return lines;
  const yesterday = dayBeforeKeyOf(now, zone);
  let last: string | undefined;
  turns.forEach((turn, at) => {
    const key = keys[at];
    if (key === undefined || key === last) return;
    last = key;
    lines.set(
      turn.id,
      key === today ? words.today : key === yesterday ? words.yesterday : words.day(turn.started, now, zone),
    );
  });
  return lines;
}

export interface ThreadProps {
  turns: TurnData[];
  look?: TurnLook;
  following?: boolean;
  depth?: 'full' | 'quiet';
  markdown?: MarkdownProfile | false;
  paced?: boolean;
  now?: number;
  locale?: string;
  timeZone?: string;
  onStop?: () => void;
  renderTurn?: (turn: TurnData) => ReactNode;
  children?: ReactNode;
  words?: Partial<ThreadWords>;
}

export function Thread(props: ThreadProps) {
  const {
    turns,
    look = 'stack',
    depth,
    markdown,
    paced,
    now,
    locale,
    timeZone,
    onStop,
    renderTurn,
    children,
    words,
  } = props;
  const said = useWords('Thread', THREAD_WORDS, words);
  const daybook = look === 'daybook';
  const clock = useNow(MINUTE, daybook ? now : (now ?? 0));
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
  const days = daybook ? daysOf(turns, clock, { locale, timeZone }, said) : undefined;
  return (
    <section data-slot="thread" data-look={daybook ? 'daybook' : undefined} data-following={following}>
      <div data-slot="thread-log" role="log" aria-live="off" aria-label={said.label} ref={ref} tabIndex={0}>
        {turns.length === 0 && <p data-slot="thread-empty">{said.empty}</p>}
        {turns.map((turn) => {
          const day = days?.get(turn.id);
          return (
            <Fragment key={turn.id}>
              {day !== undefined && (
                <div data-slot="thread-day" role="separator" aria-label={day}>
                  <span data-slot="thread-day-label">{day}</span>
                </div>
              )}
              {renderTurn ? (
                <div data-slot="thread-item">{renderTurn(turn)}</div>
              ) : (
                <TurnOnce
                  turn={turn}
                  look={look}
                  depth={depth}
                  markdown={markdown}
                  paced={paced}
                  now={now}
                  locale={locale}
                  timeZone={timeZone}
                  onStop={turn.state === 'streaming' ? onStop : undefined}
                />
              )}
            </Fragment>
          );
        })}
        {children}
      </div>
      <div data-slot="thread-announce" data-oriel-hidden="" role="status">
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
