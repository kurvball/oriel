import { useId, type ReactNode } from 'react';
import { CheckMark, ChevronMark } from '../../primitives/icons.tsx';
import { useWords } from '../../primitives/words.tsx';
import { AttentionMark } from '../attention-mark/index.ts';

export type InboxWeight = 'stopped' | 'held' | 'ahead';

export interface InboxNeed {
  id: string;
  ask: string;
  weight: InboxWeight;
  session: string;
  project?: string;
  icon?: ReactNode;
  why?: string;
  cost?: string;
  since?: string | number;
  waited?: string;
  goes?: string;
  unavailable?: string;
}

export interface NeedsInboxWords {
  title: (count: number) => string;
  about: string;
  groups: Record<InboxWeight, string>;
  waited: (since: string) => string;
  empty: string;
  emptyAbout: string;
}

export const NEEDS_INBOX_WORDS: NeedsInboxWords = {
  title: (count) => `${count} ${count === 1 ? 'session needs' : 'sessions need'} you`,
  about: 'What blocks the most work comes first, then what has waited longest. Each opens on what it needs.',
  groups: {
    stopped: 'Nothing moves until you answer',
    held: 'Held until you answer',
    ahead: 'Goes ahead unless you say',
  },
  waited: (since) => `Waiting ${since}`,
  empty: 'Nothing needs you',
  emptyAbout: 'Every session goes on without you for now. What needs you shows here.',
};

const WEIGHTS: InboxWeight[] = ['stopped', 'held', 'ahead'];

const HEADINGS = {
  2: ['h2', 'h3'],
  3: ['h3', 'h4'],
  4: ['h4', 'h5'],
  5: ['h5', 'h6'],
} as const;

const timeOf = (since: string | number | undefined) =>
  since === undefined ? Number.NaN : typeof since === 'number' ? since : Date.parse(since);

const oldestFirst = (needs: InboxNeed[]) =>
  needs
    .map((need, at) => ({ need, at, time: timeOf(need.since) }))
    .sort((a, b) => {
      const known = Number.isNaN(a.time) ? 1 : 0;
      const other = Number.isNaN(b.time) ? 1 : 0;
      if (known !== other) return known - other;
      if (known === 0 && a.time !== b.time) return a.time - b.time;
      return a.at - b.at;
    })
    .map((each) => each.need);

export interface NeedsInboxProps {
  needs: InboxNeed[];
  onFollow?: (id: string) => void;
  level?: 2 | 3 | 4 | 5;
  words?: Partial<NeedsInboxWords>;
}

export function NeedsInbox({ needs, onFollow, level = 2, words }: NeedsInboxProps) {
  const said = useWords('NeedsInbox', NEEDS_INBOX_WORDS, words);
  const id = useId();
  const [Heading, GroupHeading] = HEADINGS[level];
  const shown = needs.filter((need) => WEIGHTS.includes(need.weight));
  const empty = shown.length === 0;
  return (
    <div data-slot="needs-inbox" data-empty={empty || undefined}>
      <div data-slot="needs-inbox-head">
        {empty && (
          <span data-slot="needs-inbox-none" aria-hidden="true">
            <CheckMark />
          </span>
        )}
        <div data-slot="needs-inbox-status" role="status">
          <Heading data-slot="needs-inbox-title">{empty ? said.empty : said.title(shown.length)}</Heading>
        </div>
        <p data-slot="needs-inbox-about">{empty ? said.emptyAbout : said.about}</p>
      </div>
      {WEIGHTS.map((weight) => {
        const part = oldestFirst(shown.filter((need) => need.weight === weight));
        if (part.length === 0) return null;
        const group = `${id}-${weight}`;
        return (
          <section key={weight} data-slot="needs-inbox-group" data-weight={weight} aria-labelledby={group}>
            <GroupHeading data-slot="needs-inbox-heading" id={group}>
              {said.groups[weight]}
            </GroupHeading>
            <ul data-slot="needs-inbox-items">
              {part.map((need) => (
                <InboxRow key={need.id} need={need} onFollow={onFollow} said={said} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function InboxRow({
  need,
  onFollow,
  said,
}: {
  need: InboxNeed;
  onFollow?: (id: string) => void;
  said: NeedsInboxWords;
}) {
  const id = useId();
  const out = need.unavailable || undefined;
  const follows = onFollow !== undefined;
  const time = timeOf(need.since);
  const at = !Number.isFinite(time)
    ? undefined
    : typeof need.since === 'string'
      ? need.since
      : new Date(time).toISOString();
  const described = [
    `${id}-where`,
    need.waited ? `${id}-waited` : '',
    need.why ? `${id}-why` : '',
    need.cost ? `${id}-cost` : '',
    out ? `${id}-unavailable` : need.goes ? `${id}-goes` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <li
      data-slot="needs-inbox-item"
      data-weight={need.weight}
      data-follows={follows || undefined}
      data-unavailable={out !== undefined || undefined}
    >
      <span data-slot="needs-inbox-mark">
        <AttentionMark attention="needs" />
      </span>
      <span data-slot="needs-inbox-body">
        {follows ? (
          <button
            type="button"
            data-slot="needs-inbox-ask"
            aria-describedby={described}
            aria-disabled={out !== undefined || undefined}
            onClick={out === undefined && onFollow ? () => onFollow(need.id) : undefined}
          >
            {need.ask}
          </button>
        ) : (
          <span data-slot="needs-inbox-ask">{need.ask}</span>
        )}
        {need.waited && ' '}
        {need.waited &&
          (at ? (
            <time data-slot="needs-inbox-waited" id={`${id}-waited`} dateTime={at}>
              {said.waited(need.waited)}
            </time>
          ) : (
            <span data-slot="needs-inbox-waited" id={`${id}-waited`}>
              {said.waited(need.waited)}
            </span>
          ))}
        {(need.why || need.cost) && ' '}
        {(need.why || need.cost) && (
          <span data-slot="needs-inbox-detail">
            {need.why && (
              <span data-slot="needs-inbox-why" id={`${id}-why`}>
                {need.why}
              </span>
            )}
            {need.why && need.cost && ' · '}
            {need.cost && (
              <span data-slot="needs-inbox-cost" id={`${id}-cost`}>
                {need.cost}
              </span>
            )}
          </span>
        )}{' '}
        <span data-slot="needs-inbox-where" id={`${id}-where`}>
          {need.icon && (
            <span data-slot="needs-inbox-icon" aria-hidden="true">
              {need.icon}
            </span>
          )}
          <span data-slot="needs-inbox-session">{need.session}</span>
          {need.project && ' · '}
          {need.project && <span data-slot="needs-inbox-project">{need.project}</span>}
        </span>
        {out && ' '}
        {out && (
          <span data-slot="needs-inbox-unavailable" id={`${id}-unavailable`}>
            {out}
          </span>
        )}
      </span>
      {follows && ' '}
      {follows && (
        <span data-slot="needs-inbox-go">
          {need.goes && !out && (
            <span data-slot="needs-inbox-goes" id={`${id}-goes`}>
              {need.goes}
            </span>
          )}
          <ChevronMark />
        </span>
      )}
    </li>
  );
}
