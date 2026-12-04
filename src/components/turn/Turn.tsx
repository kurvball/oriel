import { useId } from 'react';
import type { Turn as TurnData } from '../../core/index.ts';
import { AttachmentChip } from '../attachment-chip/index.ts';
import type { MarkdownProfile } from '../markdown/index.ts';
import { Steps } from '../steps/index.ts';
import { StreamingText } from '../streaming-text/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface TurnWords {
  stopped: string;
  failed: string;
  attachments: string;
}

export const TURN_WORDS: TurnWords = {
  stopped: 'Stopped before it finished.',
  failed: "This reply didn't finish.",
  attachments: 'Attachments',
};

export interface TurnProps {
  turn: TurnData;
  depth?: 'full' | 'quiet';
  markdown?: MarkdownProfile | false;
  paced?: boolean;
  now?: number;
  onStop?: () => void;
  words?: Partial<TurnWords>;
}

export function Turn({
  turn,
  depth = 'full',
  markdown = 'safe',
  paced = true,
  now,
  onStop,
  words,
}: TurnProps) {
  const said = useWords('Turn', TURN_WORDS, words);
  const nameId = useId();
  const streaming = turn.state === 'streaming';
  const working = streaming && (turn.steps.some((step) => step.state === 'running') || turn.text === '');
  return (
    <article
      data-slot="turn"
      data-speaker={turn.speaker.kind}
      data-state={turn.state}
      aria-labelledby={nameId}
      aria-busy={streaming || undefined}
    >
      <header data-slot="turn-header">
        <span data-slot="turn-speaker" id={nameId}>
          {turn.speaker.name}
        </span>
      </header>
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
    </article>
  );
}
