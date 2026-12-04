import { useId, useRef, type RefObject } from 'react';
import { ASK_WAITING, type Ask as AskData, type AskWaiting, type Run } from '../../core/index.ts';
import type { AskAnswer } from '../ask/index.ts';
import { AskRow } from '../ask-row/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface AskListWords {
  label: string;
  groups: Record<AskWaiting, string>;
  explains: Record<AskWaiting, string>;
  count: (counts: Record<AskWaiting, number>) => string;
  empty: string;
}

export const ASK_LIST_WORDS: AskListWords = {
  label: 'Asks',
  groups: { blocked: 'Blocked on you', 'going-ahead': 'Going ahead', 'your-call': 'Your call' },
  explains: {
    blocked: 'Work stops until you answer.',
    'going-ahead': 'An agent goes ahead on its pick meanwhile: confirm it or change it while it is cheap.',
    'your-call': 'Nothing waits on these.',
  },
  count: (counts) =>
    [
      counts.blocked && `${counts.blocked} blocked`,
      counts['going-ahead'] && `${counts['going-ahead']} going ahead`,
      counts['your-call'] && `${counts['your-call']} your call`,
    ]
      .filter(Boolean)
      .join(' · '),
  empty: 'Nothing waits on you.',
};

export interface AskListProps {
  asks: AskData[];
  runs?: Run[];
  now?: number;
  onOpen?: (id: string) => void;
  onAnswer?: (id: string, answer: AskAnswer) => void;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<AskListWords>;
}

function Group({
  waiting,
  asks,
  props,
  words,
  list,
}: {
  waiting: AskWaiting;
  asks: AskData[];
  props: AskListProps;
  words: AskListWords;
  list: RefObject<HTMLDivElement | null>;
}) {
  const headingId = useId();
  const Heading = `h${props.level ?? 3}` as const;
  const title = (run: string) => props.runs?.find((each) => each.id === run)?.title;
  return (
    <section data-slot="ask-list-group" data-waiting={waiting} aria-labelledby={headingId}>
      <Heading data-slot="ask-list-heading" id={headingId}>
        {words.groups[waiting]} <span data-slot="ask-list-count">{asks.length}</span>
      </Heading>
      <p data-slot="ask-list-explains">{words.explains[waiting]}</p>
      <ul data-slot="ask-list-items">
        {asks.map((ask) => (
          <li key={ask.id}>
            <AskRow
              ask={ask}
              run={title(ask.run)}
              now={props.now}
              onOpen={props.onOpen}
              onAnswer={
                props.onAnswer
                  ? (answer) => {
                      list.current?.focus();
                      props.onAnswer?.(ask.id, answer);
                    }
                  : undefined
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AskList(props: AskListProps) {
  const said = useWords('AskList', ASK_LIST_WORDS, props.words);
  const list = useRef<HTMLDivElement>(null);
  const open = props.asks
    .filter((ask) => ask.state === 'open')
    .sort((a, b) => Date.parse(a.asked) - Date.parse(b.asked));
  const counts = Object.fromEntries(
    ASK_WAITING.map((waiting) => [waiting, open.filter((ask) => ask.waiting === waiting).length]),
  ) as Record<AskWaiting, number>;
  return (
    <div data-slot="ask-list" role="region" aria-label={said.label} ref={list} tabIndex={-1}>
      <p data-slot="ask-list-summary" role="status" data-empty={open.length === 0 || undefined}>
        {open.length === 0 ? said.empty : said.count(counts)}
      </p>
      {ASK_WAITING.filter((waiting) => counts[waiting] > 0).map((waiting) => (
        <Group
          key={waiting}
          waiting={waiting}
          asks={open.filter((ask) => ask.waiting === waiting)}
          props={props}
          words={said}
          list={list}
        />
      ))}
    </div>
  );
}
