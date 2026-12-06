import { useId, useState, type ReactNode } from 'react';
import type { Attention } from '../../core/index.ts';
import { CheckMark, ChevronMark, CloseMark, ReplyMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useFocusOnce } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';
import { AttentionMark } from '../attention-mark/index.ts';

export type PlanPhaseState = 'merged' | 'waiting' | 'approved' | 'building' | 'ready' | 'stopped' | 'later';

export type PlanItemState = 'planned' | 'waits' | 'building' | 'done' | 'stopped';

export type PlanChange = 'new' | 'changed';

export interface PlanItem {
  id: string;
  title: string;
  about?: string;
  state: PlanItemState;
  who?: string;
  change?: PlanChange;
}

export interface PlanTry {
  title: string;
  works?: boolean | null;
  said?: string;
}

export interface PlanPhase {
  id: string;
  title: string;
  about?: string;
  state: PlanPhaseState;
  status?: string;
  attention?: Attention;
  callout?: string;
  record?: string;
  items?: PlanItem[];
  later?: string;
  tries?: PlanTry[];
}

export interface PlanAsk {
  phase: string;
  item?: string;
}

export interface PlanGoTo {
  phase: string;
  count: number;
}

export interface PhasePlanWords {
  phases: string;
  phase: (number: number, count: number) => string;
  states: Record<PlanPhaseState, string>;
  items: (count: number) => string;
  itemsTitle: string;
  noItems: string;
  item: (number: number) => string;
  itemStates: Record<PlanItemState, string>;
  changes: Record<PlanChange, string>;
  tries: string;
  works: string;
  doesnt: string;
  untried: string;
  askPhase: (title: string) => string;
  askItem: (title: string) => string;
  openAll: string;
  foldAll: string;
  empty: string;
  loading: string;
}

export const PHASE_PLAN_WORDS: PhasePlanWords = {
  phases: 'Phases',
  phase: (number, count) => `Phase ${number} of ${count}:`,
  states: {
    merged: 'Merged',
    waiting: 'Its plan waits for your OK',
    approved: 'Approved',
    building: 'Being built',
    ready: 'Ready to try',
    stopped: 'Stopped',
    later: 'Later',
  },
  items: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
  itemsTitle: 'Items',
  noItems: 'Planned once the phase before it is in.',
  item: (number) => `Item ${number}:`,
  itemStates: { planned: 'Planned', waits: 'Waits', building: 'Building', done: 'Done', stopped: 'Stopped' },
  changes: { new: 'New', changed: 'Changed' },
  tries: 'Tries',
  works: 'It works',
  doesnt: 'It doesn’t',
  untried: 'Not tried yet',
  askPhase: (title) => `Ask about ${title}`,
  askItem: (title) => `Ask about ${title}`,
  openAll: 'Open all',
  foldAll: 'Fold all',
  empty: 'No plan yet',
  loading: 'Opening the plan',
};

const ATTENTION: Record<PlanPhaseState, Attention> = {
  merged: 'none',
  waiting: 'needs',
  approved: 'running',
  building: 'running',
  ready: 'needs',
  stopped: 'needs',
  later: 'none',
};

const ITEM_ATTENTION: Record<PlanItemState, Attention> = {
  planned: 'none',
  waits: 'none',
  building: 'running',
  done: 'none',
  stopped: 'needs',
};

const HEADINGS = {
  2: ['h2', 'h3', 'h4'],
  3: ['h3', 'h4', 'h5'],
  4: ['h4', 'h5', 'h6'],
} as const;

const opensFirst = (phase: PlanPhase) => phase.state !== 'merged' && phase.state !== 'later';

export interface PhasePlanProps {
  title: string;
  status?: string;
  attention?: Attention;
  phases: PlanPhase[];
  loading?: boolean;
  open?: string[];
  onOpenChange?: (open: string[]) => void;
  goTo?: PlanGoTo;
  onAsk?: (ask: PlanAsk) => void;
  tools?: ReactNode;
  level?: 2 | 3 | 4;
  words?: Partial<PhasePlanWords>;
}

export function PhasePlan({
  title,
  status,
  attention = 'none',
  phases,
  loading = false,
  open,
  onOpenChange,
  goTo,
  onAsk,
  tools,
  level = 2,
  words,
}: PhasePlanProps) {
  const said = useWords('PhasePlan', PHASE_PLAN_WORDS, words);
  const id = useId();
  const [own, setOwn] = useState<string[]>();
  const [went, setWent] = useState<PlanGoTo>();
  const opened = open ?? own ?? phases.filter(opensFirst).map((phase) => phase.id);
  const found = goTo !== undefined && !loading && phases.some((phase) => phase.id === goTo.phase);
  if (goTo && found && (goTo.phase !== went?.phase || goTo.count !== went.count)) {
    setWent(goTo);
    if (open === undefined && !opened.includes(goTo.phase)) setOwn([...opened, goTo.phase]);
  }
  const change = (next: string[]) => {
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const { target: focusGoTo } = useFocusOnce(
    goTo && found ? `${goTo.phase}:${goTo.count}` : undefined,
    false,
  );
  const [Heading, PhaseHeading, PartHeading] = HEADINGS[level];
  const allOpen = phases.length > 0 && phases.every((phase) => opened.includes(phase.id));
  const body = loading ? (
    <p data-slot="phase-plan-empty" role="status">
      {said.loading}
    </p>
  ) : phases.length === 0 ? (
    <p data-slot="phase-plan-empty">{said.empty}</p>
  ) : (
    <ol data-slot="phase-plan-phases" aria-label={said.phases}>
      {phases.map((phase, at) => {
        const isOpen = opened.includes(phase.id);
        const mark = phase.attention ?? ATTENTION[phase.state];
        const part = `${id}-${at}`;
        const items = phase.items ?? [];
        return (
          <li key={phase.id} data-slot="phase-plan-phase" data-state={phase.state}>
            <div data-slot="phase-plan-head">
              <span data-slot="phase-plan-number" aria-hidden="true">
                {phase.state === 'merged' ? <CheckMark /> : at + 1}
              </span>
              <PhaseHeading data-slot="phase-plan-title">
                <button
                  ref={goTo?.phase === phase.id ? focusGoTo : undefined}
                  type="button"
                  data-slot="phase-plan-toggle"
                  aria-expanded={isOpen}
                  aria-controls={`${part}-body`}
                  aria-describedby={`${part}-status`}
                  onClick={() =>
                    change(isOpen ? opened.filter((each) => each !== phase.id) : [...opened, phase.id])
                  }
                >
                  <span data-oriel-hidden="">{said.phase(at + 1, phases.length)}</span> {phase.title}
                  <ChevronMark />
                </button>
              </PhaseHeading>
              <span data-slot="phase-plan-status" id={`${part}-status`} data-attention={mark}>
                <AttentionMark attention={mark} />
                {phase.status || said.states[phase.state]}
              </span>
            </div>
            <div data-slot="phase-plan-body" id={`${part}-body`} hidden={!isOpen}>
              {phase.about && <p data-slot="phase-plan-about">{phase.about}</p>}
              {phase.callout && <p data-slot="phase-plan-callout">{phase.callout}</p>}
              {phase.record && (
                <p data-slot="phase-plan-record">
                  <CheckMark />
                  {phase.record}
                </p>
              )}
              {(items.length > 0 || phase.state !== 'merged') && (
                <div data-slot="phase-plan-part">
                  <PartHeading data-slot="phase-plan-label">
                    {items.length > 0 ? said.items(items.length) : said.itemsTitle}
                  </PartHeading>
                  {items.length > 0 ? (
                    <ol data-slot="phase-plan-items">
                      {items.map((item, number) => (
                        <PlanItemRow
                          key={item.id}
                          item={item}
                          number={number + 1}
                          said={said}
                          onAsk={onAsk && (() => onAsk({ phase: phase.id, item: item.id }))}
                        />
                      ))}
                    </ol>
                  ) : (
                    <p data-slot="phase-plan-later">{phase.later || said.noItems}</p>
                  )}
                </div>
              )}
              {phase.tries && phase.tries.length > 0 && (
                <div data-slot="phase-plan-part">
                  <PartHeading data-slot="phase-plan-label">{said.tries}</PartHeading>
                  <ul data-slot="phase-plan-tries">
                    {phase.tries.map((each, number) => (
                      <li
                        key={`${each.title}:${number}`}
                        data-slot="phase-plan-try"
                        data-works={each.works == null ? undefined : each.works}
                      >
                        <span data-slot="phase-plan-try-mark">
                          {each.works === true && <CheckMark />}
                          {each.works === false && <CloseMark />}
                        </span>
                        <span data-slot="phase-plan-try-title">{each.title}</span>
                        {each.works != null && ' '}
                        {each.works != null && (
                          <span data-slot="phase-plan-try-said">
                            {each.works ? said.works : said.doesnt}
                            {each.said && ` · ${each.said}`}
                          </span>
                        )}
                        {each.works === null && ' '}
                        {each.works === null && <span data-slot="phase-plan-try-said">{said.untried}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {onAsk && (
                <div data-slot="phase-plan-actions">
                  <OrielButton slot="phase-plan-ask" look="quiet" onClick={() => onAsk({ phase: phase.id })}>
                    <ReplyMark />
                    {said.askPhase(phase.title)}
                  </OrielButton>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
  return (
    <section data-slot="phase-plan" aria-labelledby={`${id}-title`} aria-busy={loading || undefined}>
      <header data-slot="phase-plan-header">
        <Heading data-slot="phase-plan-name" id={`${id}-title`}>
          {title}
        </Heading>
        {status && (
          <span data-slot="phase-plan-where" data-attention={attention}>
            <AttentionMark attention={attention} />
            {status}
          </span>
        )}
        <div data-slot="phase-plan-tools">
          {tools}
          {phases.length > 1 && !loading && (
            <OrielButton
              slot="phase-plan-fold"
              look="quiet"
              onClick={() => change(allOpen ? [] : phases.map((phase) => phase.id))}
            >
              {allOpen ? said.foldAll : said.openAll}
            </OrielButton>
          )}
        </div>
      </header>
      {body}
    </section>
  );
}

function PlanItemRow({
  item,
  number,
  said,
  onAsk,
}: {
  item: PlanItem;
  number: number;
  said: PhasePlanWords;
  onAsk?: () => void;
}) {
  const mark = ITEM_ATTENTION[item.state];
  return (
    <li data-slot="phase-plan-item" data-state={item.state} data-change={item.change}>
      <span data-slot="phase-plan-item-mark">
        {item.state === 'done' ? <CheckMark /> : <AttentionMark attention={mark} />}
      </span>
      <span data-slot="phase-plan-item-words">
        <span data-slot="phase-plan-item-title">
          <span data-oriel-hidden="">{said.item(number)}</span> {item.title}
        </span>{' '}
        <span data-slot="phase-plan-item-state">{said.itemStates[item.state]}</span>
        {item.change && ' '}
        {item.change && <span data-slot="phase-plan-change">{said.changes[item.change]}</span>}
        {item.about && ' '}
        {item.about && <span data-slot="phase-plan-item-about">{item.about}</span>}
        {item.who && ' '}
        {item.who && <span data-slot="phase-plan-item-who">{item.who}</span>}
      </span>
      {onAsk && (
        <OrielTip content={said.askItem(item.title)}>
          <button
            type="button"
            data-slot="phase-plan-item-ask"
            aria-label={said.askItem(item.title)}
            onClick={onAsk}
          >
            <ReplyMark />
          </button>
        </OrielTip>
      )}
    </li>
  );
}
