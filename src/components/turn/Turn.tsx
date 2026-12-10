import { useId, useMemo } from 'react';
import type { Turn as TurnData } from '../../core/index.ts';
import { clockOf, type ClockZone } from '../../primitives/clock.ts';
import { useHost } from '../../primitives/host.tsx';
import { CheckMark, CopyMark, ReplyMark } from '../../primitives/icons.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useCopied, type CopyState } from '../../primitives/useCopied.ts';
import { AttachmentChip } from '../attachment-chip/index.ts';
import { plainText, type MarkdownProfile } from '../markdown/index.ts';
import { ReadAloudButton } from '../read-aloud-button/index.ts';
import { Steps } from '../steps/index.ts';
import { StreamingText } from '../streaming-text/index.ts';
import { useWords } from '../../primitives/words.tsx';

export type TurnLook = 'stack' | 'daybook';

export interface TurnWords {
  stopped: string;
  failed: string;
  attachments: string;
  quoted: string;
  at: (speaker: string, time: string) => string;
  time: (at: string, zone: ClockZone) => string;
  copy: string;
  copied: string;
  copyFailed: string;
}

export const TURN_WORDS: TurnWords = {
  stopped: 'Stopped before it finished.',
  failed: "This reply didn't finish.",
  attachments: 'Attachments',
  quoted: 'In answer to: ',
  at: (speaker, time) => `${speaker}, at ${time}`,
  time: clockOf,
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Couldn’t copy',
};

export interface TurnProps {
  turn: TurnData;
  look?: TurnLook;
  quote?: string;
  depth?: 'full' | 'quiet';
  markdown?: MarkdownProfile | false;
  paced?: boolean;
  now?: number;
  locale?: string;
  timeZone?: string;
  copyState?: CopyState;
  onStop?: () => void;
  words?: Partial<TurnWords>;
}

interface SaidProps {
  turn: TurnData;
  time: string;
  copyState: CopyState | undefined;
  words: TurnWords;
}

function Said({ turn, time, copyState, words }: SaidProps) {
  const host = useHost();
  const copying = useCopied(host.copy);
  const state = copyState ?? copying.state;
  const settled = turn.state !== 'streaming' && turn.text !== '';
  const spoken = useMemo(() => (settled ? plainText(turn.text) : ''), [settled, turn.text]);
  const status = state === 'copied' ? words.copied : state === 'failed' ? words.copyFailed : '';
  return (
    <footer data-slot="turn-said">
      {settled && (
        <span data-slot="turn-actions">
          <ReadAloudButton text={spoken} />
          <OrielTip content={status || words.copy}>
            <button
              type="button"
              data-slot="turn-copy"
              data-state={state}
              aria-label={words.copy}
              onClick={() => copying.copyText(turn.text)}
            >
              {state === 'copied' ? <CheckMark /> : <CopyMark />}
            </button>
          </OrielTip>
          <span data-slot="turn-status" data-oriel-hidden="" role="status">
            {status}
          </span>
        </span>
      )}
      {turn.speaker.kind === 'teammate' ? (
        <span data-slot="turn-by" aria-hidden="true">
          {words.at(turn.speaker.name, time)}
        </span>
      ) : (
        <time data-slot="turn-time" dateTime={turn.started} aria-hidden="true">
          {time}
        </time>
      )}
    </footer>
  );
}

export function Turn({
  turn,
  look = 'stack',
  quote,
  depth = 'full',
  markdown = 'safe',
  paced = true,
  now,
  locale,
  timeZone,
  copyState,
  onStop,
  words,
}: TurnProps) {
  const said = useWords('Turn', TURN_WORDS, words);
  const nameId = useId();
  const daybook = look === 'daybook';
  const time = said.time(turn.started, { locale, timeZone });
  const streaming = turn.state === 'streaming';
  const working = streaming && (turn.steps.some((step) => step.state === 'running') || turn.text === '');
  return (
    <article
      data-slot="turn"
      data-look={daybook ? 'daybook' : undefined}
      data-speaker={turn.speaker.kind}
      data-state={turn.state}
      aria-labelledby={nameId}
      aria-busy={streaming || undefined}
    >
      <header data-slot="turn-header" data-oriel-hidden={daybook ? '' : undefined}>
        <span data-slot="turn-speaker" id={nameId}>
          {daybook ? said.at(turn.speaker.name, time) : turn.speaker.name}
        </span>
      </header>
      {quote && (
        <p data-slot="turn-quote">
          <ReplyMark />
          <span data-oriel-hidden="">{said.quoted}</span>
          <span data-slot="turn-quote-text">{quote}</span>
        </p>
      )}
      {turn.attachments.length > 0 && (
        <ul data-slot="turn-attachments" aria-label={said.attachments}>
          {turn.attachments.map((attachment) => (
            <li key={attachment.id}>
              <AttachmentChip name={attachment.name} kind={attachment.kind} size={attachment.size} />
            </li>
          ))}
        </ul>
      )}
      {(turn.steps.length > 0 || (depth === 'quiet' && streaming)) && (
        <Steps
          steps={turn.steps}
          depth={depth}
          working={working}
          activity={turn.activity}
          started={turn.started}
          ended={turn.ended}
          now={now}
          onStop={streaming ? onStop : undefined}
        />
      )}
      {(turn.text !== '' || (streaming && depth === 'full' && !working)) && (
        <StreamingText text={turn.text} streaming={streaming} paced={paced} markdown={markdown} />
      )}
      {turn.state === 'stopped' && (
        <p data-slot="turn-note" data-tone="stopped">
          {said.stopped}
        </p>
      )}
      {turn.state === 'failed' && (
        <p data-slot="turn-note" data-tone="failed">
          {said.failed}
        </p>
      )}
      {daybook && <Said turn={turn} time={time} copyState={copyState} words={said} />}
    </article>
  );
}
