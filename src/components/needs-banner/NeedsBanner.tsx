import { useId, useState, type ReactNode, type RefCallback } from 'react';
import { AlertMark, CheckMark, ChevronMark, MoreMark, ReplyMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import type { MenuGroup, MenuItem } from '../../primitives/host.tsx';
import { OrielMenu, OrielTip } from '../../primitives/popups.tsx';
import { useFocusOnChange, useFocusOnMount } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';
import { AttentionMark } from '../attention-mark/index.ts';

export type NeedDoes = 'open' | 'answer' | 'tell' | 'later' | 'own';

export interface NeedAction {
  id: string;
  label: string;
  does: NeedDoes;
  icon?: ReactNode;
  shown?: string;
}

export interface Need {
  id: string;
  ask: string;
  why: string;
  cost?: string;
  actions: NeedAction[];
  for?: { name: string; role?: string };
}

export interface SetAside {
  need: Need;
  back: string;
}

export interface NeedsBannerWords {
  label: string;
  summary: string;
  now: string;
  forWhom: (name: string) => string;
  forRole: (role: string | undefined) => string;
  apart: string;
  more: (count: number) => string;
  why: string;
  setAsideCount: (count: number) => string;
  less: string;
  next: string;
  setAside: string;
  back: (when: string) => string;
  bringBack: string;
  actions: string;
  quote: string;
  rewriting: string;
  clear: string;
  nothingElse: string;
  outOfDate: string;
  retry: string;
  retrying: string;
}

export const NEEDS_BANNER_WORDS: NeedsBannerWords = {
  label: 'Needs you',
  summary: 'Summary',
  now: 'Now',
  forWhom: (name) => `For ${name}`,
  forRole: (role) => (role ? `, ${role}: ` : ': '),
  apart: ' · ',
  more: (count) => `${count} more`,
  why: 'Why',
  setAsideCount: (count) => `${count} set aside`,
  less: 'Show less',
  next: 'Then',
  setAside: 'Set aside',
  back: (when) => `Back at ${when}`,
  bringBack: 'Bring it back now',
  actions: 'More actions',
  quote: 'Ask about this',
  rewriting: 'Rewriting this, now that what needs you has changed…',
  clear: 'Nothing needs you now',
  nothingElse: 'nothing else needs you',
  outOfDate: 'What needs you may be out of date.',
  retry: 'Retry',
  retrying: 'Trying…',
};

export interface NeedsBannerProps {
  needs: Need[];
  summary?: ReactNode;
  rewriting?: boolean;
  summaryActions?: ReactNode;
  aside?: SetAside[];
  closed?: { text: string; next: string };
  cleared?: boolean;
  carriesOn?: string;
  unavailable?: string;
  retrying?: boolean;
  onRetry?: () => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  marked?: string;
  onAct: (need: Need, action: NeedAction) => void;
  onQuote?: (need: Need) => void;
  onBringBack?: (need: Need) => void;
  more?: (need: Need) => MenuItem[];
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<NeedsBannerWords>;
}

interface RowProps {
  need: Need;
  now?: boolean;
  marked: boolean;
  focus?: RefCallback<HTMLElement>;
  unavailable?: string;
  said: NeedsBannerWords;
  onAct: (need: Need, action: NeedAction) => void;
  onQuote?: (need: Need) => void;
  more?: (need: Need) => MenuItem[];
  children?: ReactNode;
}

function MainAction({
  need,
  action,
  focus,
  unavailable,
  onAct,
}: {
  need: Need;
  action: NeedAction;
  focus?: RefCallback<HTMLElement>;
  unavailable?: string;
  onAct: (need: Need, action: NeedAction) => void;
}) {
  const button = (
    <button
      ref={focus}
      type="button"
      data-slot="needs-banner-main"
      data-does={action.does}
      data-shown={action.shown !== undefined || action.icon === undefined || undefined}
      aria-label={action.icon && !action.shown ? action.label : undefined}
      aria-disabled={unavailable !== undefined || undefined}
      onClick={unavailable === undefined ? () => onAct(need, action) : undefined}
    >
      {action.icon && (
        <span data-slot="needs-banner-icon" aria-hidden="true">
          {action.icon}
        </span>
      )}
      {action.icon ? action.shown : action.label}
    </button>
  );
  const note = unavailable ?? (action.icon && action.shown ? action.label : undefined);
  if (note !== undefined) {
    return (
      <OrielTip content={note} look="note">
        {button}
      </OrielTip>
    );
  }
  return action.icon ? <OrielTip content={action.label}>{button}</OrielTip> : button;
}

function NeedRow({
  need,
  now = false,
  marked,
  focus,
  unavailable,
  said,
  onAct,
  onQuote,
  more,
  children,
}: RowProps) {
  const [main, ...others] = need.actions;
  const extra: MenuItem[] = [
    ...(onQuote
      ? [{ id: 'oriel-quote', label: said.quote, icon: <ReplyMark />, onSelect: () => onQuote(need) }]
      : []),
    ...(more?.(need) ?? []),
  ];
  const groups: MenuGroup[] = [
    {
      items: others.map((action) => ({
        id: action.id,
        label: action.label,
        icon: action.icon,
        onSelect: () => onAct(need, action),
      })),
    },
    { items: extra },
  ].map((group) =>
    unavailable === undefined ? group : { items: group.items.map((item) => ({ ...item, unavailable })) },
  );
  return (
    <div
      data-slot="needs-banner-need"
      data-need={need.id}
      data-now={now || undefined}
      data-for={need.for ? true : undefined}
      data-marked={marked || undefined}
    >
      <span data-slot="needs-banner-sign">{!need.for && <AttentionMark attention="needs" />}</span>
      <span data-slot="needs-banner-body">
        <span data-slot="needs-banner-ask">
          {now && <span data-slot="needs-banner-now">{said.now}</span>}
          {need.for && (
            <span data-slot="needs-banner-for">
              {said.forWhom(need.for.name)}
              <span data-oriel-hidden="">{said.forRole(need.for.role)}</span>
            </span>
          )}
          {need.ask}
        </span>
        <span data-slot="needs-banner-why">{[need.why, need.cost].filter(Boolean).join(said.apart)}</span>
      </span>
      <span
        data-slot="needs-banner-actions"
        data-look={now && unavailable === undefined ? 'primary' : 'outline'}
        data-split={(main && groups.some((group) => group.items.length > 0)) || undefined}
        data-unavailable={unavailable !== undefined || undefined}
      >
        {main && (
          <MainAction need={need} action={main} focus={focus} unavailable={unavailable} onAct={onAct} />
        )}
        <OrielMenu
          trigger={
            <OrielTip content={said.actions}>
              <button type="button" data-slot="needs-banner-menu" aria-label={said.actions}>
                <MoreMark />
              </button>
            </OrielTip>
          }
          groups={groups}
        />
      </span>
      {children}
    </div>
  );
}

export function NeedsBanner({
  needs,
  summary,
  rewriting = false,
  summaryActions,
  aside = [],
  closed,
  cleared = false,
  carriesOn,
  unavailable,
  retrying = false,
  onRetry,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  marked,
  onAct,
  onQuote,
  onBringBack,
  more,
  level = 3,
  words,
}: NeedsBannerProps) {
  const said = useWords('NeedsBanner', NEEDS_BANNER_WORDS, words);
  const [chosen, setChosen] = useState(defaultOpen);
  const [seen, setSeen] = useState<string>();
  const moreId = useId();
  const focus = useFocusOnMount();
  const focusMarked = useFocusOnChange(marked);
  const [now, ...waiting] = needs;
  if (marked !== seen) {
    setSeen(marked);
    if (waiting.some((need) => need.id === marked)) setChosen(true);
  }
  const told = summary !== undefined || rewriting;
  const opens = waiting.length > 0 || told || aside.length > 0;
  const expanded = opens && (controlled ?? chosen);
  const Heading = `h${level}` as const;
  const toggle = () => {
    focus.arm();
    setChosen(!expanded);
    onOpenChange?.(!expanded);
  };
  if (now === undefined) {
    if (!cleared) return null;
    return (
      <section data-slot="needs-banner" data-state="clear" aria-label={said.label}>
        <div data-slot="needs-banner-need" data-now="" role="status">
          <span data-slot="needs-banner-done" aria-hidden="true">
            <CheckMark />
          </span>
          <span data-slot="needs-banner-body">
            <span data-slot="needs-banner-ask">{closed ? closed.text : said.clear}</span>
            {(closed || carriesOn) && (
              <span data-slot="needs-banner-why">
                {closed ? `${closed.next}${said.apart}${said.nothingElse}` : carriesOn}
              </span>
            )}
          </span>
        </div>
      </section>
    );
  }
  const row = (need: Need, children?: ReactNode, first = false) => (
    <NeedRow
      need={need}
      now={first}
      marked={marked === need.id}
      focus={marked === need.id ? focusMarked : undefined}
      unavailable={unavailable}
      said={said}
      onAct={onAct}
      onQuote={onQuote}
      more={more}
    >
      {children}
    </NeedRow>
  );
  return (
    <section
      data-slot="needs-banner"
      aria-label={said.label}
      data-open={expanded || undefined}
      data-more={(!expanded && waiting.length > 0) || undefined}
      data-unavailable={unavailable !== undefined || undefined}
    >
      {closed && (
        <div data-slot="needs-banner-notice" data-look="closed" role="status">
          <CheckMark />
          <span data-slot="needs-banner-notice-text">
            <strong>{closed.text}</strong>
            {said.apart}
            {closed.next}
          </span>
        </div>
      )}
      {unavailable !== undefined && (
        <div data-slot="needs-banner-notice" data-look="unavailable" role="status">
          <AlertMark />
          <span data-slot="needs-banner-notice-text">
            <strong>{unavailable}</strong>
            {said.apart}
            {said.outOfDate}
          </span>
          {onRetry && (
            <OrielButton
              slot="needs-banner-retry"
              look="quiet"
              reason={retrying ? said.retrying : undefined}
              onClick={onRetry}
            >
              {said.retry}
            </OrielButton>
          )}
        </div>
      )}
      <div data-slot="needs-banner-open" id={moreId} hidden={!expanded}>
        <div data-slot="needs-banner-head">
          <span data-slot="needs-banner-who">{told ? said.summary : said.label}</span>
          <span data-slot="needs-banner-head-actions">
            {summaryActions}
            {expanded && (
              <OrielTip content={said.less}>
                <button
                  ref={focus.ref}
                  type="button"
                  data-slot="needs-banner-less"
                  aria-label={said.less}
                  aria-expanded={true}
                  aria-controls={moreId}
                  onClick={toggle}
                >
                  <ChevronMark />
                </button>
              </OrielTip>
            )}
          </span>
        </div>
        <div data-slot="needs-banner-more">
          {rewriting ? (
            <div data-slot="needs-banner-rewriting">
              <p role="status">{said.rewriting}</p>
              <span data-slot="needs-banner-rewriting-line" aria-hidden="true" />
              <span data-slot="needs-banner-rewriting-line" aria-hidden="true" />
            </div>
          ) : (
            summary !== undefined && <div data-slot="needs-banner-summary">{summary}</div>
          )}
          {waiting.length > 0 && (
            <>
              <Heading data-slot="needs-banner-part">{said.next}</Heading>
              <ol data-slot="needs-banner-list">
                {waiting.map((need) => (
                  <li key={need.id}>{row(need)}</li>
                ))}
              </ol>
            </>
          )}
          {aside.length > 0 && (
            <>
              <Heading data-slot="needs-banner-part">{said.setAside}</Heading>
              <ol data-slot="needs-banner-list">
                {aside.map(({ need, back }) => (
                  <li key={need.id}>
                    <div data-slot="needs-banner-need" data-need={need.id} data-aside="">
                      <span data-slot="needs-banner-sign" />
                      <span data-slot="needs-banner-body">
                        <span data-slot="needs-banner-ask">{need.ask}</span>
                        <span data-slot="needs-banner-why">{said.back(back)}</span>
                      </span>
                      {onBringBack && (
                        <span data-slot="needs-banner-actions" data-look="outline">
                          <OrielButton
                            slot="needs-banner-bring-back"
                            look="quiet"
                            reason={unavailable}
                            onClick={() => onBringBack(need)}
                          >
                            {said.bringBack}
                          </OrielButton>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
      {row(
        now,
        opens && !expanded && (
          <button
            ref={focus.ref}
            type="button"
            data-slot="needs-banner-toggle"
            aria-expanded={false}
            aria-controls={moreId}
            onClick={toggle}
          >
            {waiting.length > 0
              ? said.more(waiting.length)
              : told
                ? said.why
                : said.setAsideCount(aside.length)}
            <ChevronMark />
          </button>
        ),
        true,
      )}
    </section>
  );
}
