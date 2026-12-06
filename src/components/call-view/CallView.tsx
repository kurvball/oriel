import { useId, type ReactNode } from 'react';
import { MarkedLines, pretty } from '../../primitives/lines.tsx';
import { useWords } from '../../primitives/words.tsx';
import type { TryMode } from '../try-frame/index.ts';
import { TryFailures, type TryBroke, type TryFailure } from '../try-failures/index.ts';

type Side = Exclude<TryMode, 'diff'>;

export interface CallAnswer {
  status?: number | null;
  contentType?: string | null;
  body?: unknown;
  who?: string;
}

export interface CallViewWords {
  on: Record<Side, string>;
  request: string;
  answer: string;
  status: string;
  none: string;
  was: (value: string) => string;
  as: (who: string) => string;
  notRun: string;
  only: Record<Side, string>;
}

export const CALL_VIEW_WORDS: CallViewWords = {
  on: { base: 'On the base', head: 'On the head' },
  request: 'Request',
  answer: 'Answer',
  status: 'Status',
  none: 'none',
  was: (value) => `was ${value}`,
  as: (who) => `as ${who}`,
  notRun: 'Not run yet.',
  only: { base: 'Only on the base: ', head: 'Only on the head: ' },
};

export interface CallViewProps {
  side: Side;
  title?: string;
  request?: string;
  answer?: CallAnswer | null;
  against?: CallAnswer | null;
  failures?: TryFailure[];
  broke?: TryBroke | null;
  tools?: ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<CallViewWords>;
}

export function CallView({
  side,
  title,
  request,
  answer,
  against,
  failures,
  broke,
  tools,
  level = 3,
  words,
}: CallViewProps) {
  const said = useWords('CallView', CALL_VIEW_WORDS, words);
  const id = useId();
  const below = Math.min(level + 1, 6) as 3 | 4 | 5 | 6;
  const Heading = `h${level}` as const;
  const Part = `h${below}` as const;
  const statusOf = (status?: number | null) => (status == null ? said.none : String(status));
  const statusChanged = answer && against && (answer.status ?? null) !== (against.status ?? null);
  const typeChanged = answer && against && (answer.contentType || null) !== (against.contentType || null);
  const ok = answer?.status != null && answer.status < 400;
  return (
    <section data-slot="call-view" data-side={side} aria-labelledby={id}>
      <Heading id={id} data-slot="call-view-title">
        {title ?? said.on[side]}
      </Heading>
      {(request !== undefined || tools) && (
        <div data-slot="call-view-request">
          <Part data-slot="call-view-request-label">{said.request}</Part>
          {request !== undefined && (
            <pre data-slot="call-view-request-text">
              <code>{request}</code>
            </pre>
          )}
          {tools && <div data-slot="call-view-tools">{tools}</div>}
        </div>
      )}
      <div data-slot="call-view-answer">
        <Part data-slot="call-view-answer-label">{said.answer}</Part>
        {answer ? (
          <>
            <p data-slot="call-view-meta">
              <span
                data-slot="call-view-status"
                data-ok={ok || undefined}
                data-changed={statusChanged || undefined}
              >
                <span data-oriel-hidden="">{said.status} </span>
                {statusOf(answer.status)}
              </span>
              {statusChanged && ' '}
              {statusChanged && <span data-slot="call-view-was">{said.was(statusOf(against.status))}</span>}
              {answer.contentType && ' '}
              {answer.contentType && (
                <span data-slot="call-view-type" data-changed={typeChanged || undefined}>
                  {answer.contentType}
                </span>
              )}
              {typeChanged && ' '}
              {typeChanged && (
                <span data-slot="call-view-was">{said.was(against.contentType || said.none)}</span>
              )}
              {answer.who && ' '}
              {answer.who && <span data-slot="call-view-who">{said.as(answer.who)}</span>}
            </p>
            <MarkedLines
              slot="call-view-body"
              text={pretty(answer.body)}
              against={against ? pretty(against.body) : null}
              only={said.only[side]}
              json={typeof answer.body !== 'string'}
            />
          </>
        ) : (
          <p data-slot="call-view-not-run">{said.notRun}</p>
        )}
      </div>
      <TryFailures failures={failures} broke={broke} level={below} />
    </section>
  );
}
