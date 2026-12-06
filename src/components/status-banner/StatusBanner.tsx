import { useId, useState } from 'react';
import { ChevronMark } from '../../primitives/icons.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useFocusOnMount } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';
import { AttentionMark } from '../attention-mark/index.ts';
import { Elapsed } from '../elapsed/index.ts';

export interface Doing {
  id: string;
  who: string;
  what: string;
  since: string | number;
}

export interface StatusBannerWords {
  label: string;
  atWork: (count: number) => string;
  next: string;
  less: string;
}

export const STATUS_BANNER_WORDS: StatusBannerWords = {
  label: 'Going on now',
  atWork: (count) => `${count} at work`,
  next: 'Next',
  less: 'Show less',
};

export interface StatusBannerProps {
  headline: string;
  detail?: string;
  doing?: Doing[];
  next?: string[];
  now?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  words?: Partial<StatusBannerWords>;
}

export function StatusBanner({
  headline,
  detail,
  doing = [],
  next = [],
  now,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  words,
}: StatusBannerProps) {
  const said = useWords('StatusBanner', STATUS_BANNER_WORDS, words);
  const [chosen, setChosen] = useState(defaultOpen);
  const moreId = useId();
  const focus = useFocusOnMount();
  const busy = doing.length > 0;
  if (!busy && chosen) setChosen(false);
  const expanded = busy && (controlled ?? chosen);
  const toggle = () => {
    focus.arm();
    setChosen(!expanded);
    onOpenChange?.(!expanded);
  };
  return (
    <section
      data-slot="status-banner"
      aria-label={said.label}
      data-open={expanded || undefined}
      data-busy={busy || undefined}
    >
      <div data-slot="status-banner-open" id={moreId} hidden={!expanded}>
        <div data-slot="status-banner-head">
          <span data-slot="status-banner-who">{said.label}</span>
          {expanded && (
            <OrielTip content={said.less}>
              <button
                ref={focus.ref}
                type="button"
                data-slot="status-banner-less"
                aria-label={said.less}
                aria-expanded={true}
                aria-controls={moreId}
                onClick={toggle}
              >
                <ChevronMark />
              </button>
            </OrielTip>
          )}
        </div>
        {expanded && (
          <div data-slot="status-banner-more">
            <ol data-slot="status-banner-list">
              {doing.map((each) => (
                <li key={each.id} data-slot="status-banner-row" data-kind="doing">
                  <span data-slot="status-banner-sign">
                    <AttentionMark attention="running" />
                  </span>
                  <span data-slot="status-banner-body">
                    <span data-slot="status-banner-what">{each.what}</span>
                    <span data-slot="status-banner-who-does">{each.who}</span>
                  </span>
                  <span data-slot="status-banner-time">
                    <Elapsed from={each.since} now={now} />
                  </span>
                </li>
              ))}
            </ol>
            {next.length > 0 && (
              <>
                <h3 data-slot="status-banner-part">{said.next}</h3>
                <ol data-slot="status-banner-list">
                  {next.map((each, at) => (
                    <li key={`${at}:${each}`} data-slot="status-banner-row" data-kind="next">
                      <span data-slot="status-banner-sign" />
                      <span data-slot="status-banner-body">
                        <span data-slot="status-banner-what">{each}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        )}
      </div>
      <div data-slot="status-banner-now">
        <span data-slot="status-banner-sign">{busy && <AttentionMark attention="running" />}</span>
        <span data-slot="status-banner-body">
          <span data-slot="status-banner-headline">{headline}</span>
          {detail && <span data-slot="status-banner-detail">{detail}</span>}
        </span>
        {busy && !expanded && (
          <button
            ref={focus.ref}
            type="button"
            data-slot="status-banner-toggle"
            aria-expanded={false}
            aria-controls={moreId}
            onClick={toggle}
          >
            {said.atWork(doing.length)}
            <ChevronMark />
          </button>
        )}
      </div>
    </section>
  );
}
