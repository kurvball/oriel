import { useId, useState } from 'react';
import { formatElapsed, type Step, type StepState } from '../../core/index.ts';
import { ChevronMark } from '../../primitives/icons.tsx';
import { useElapsed } from '../../primitives/useElapsed.ts';
import { LiveLine } from '../live-line/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface StepsWords {
  worked: (time: string, count: number) => string;
  working: (count: number) => string;
  count: (count: number) => string;
  states: Record<StepState, string>;
  output: (label: string) => string;
  stop: string;
}

const steps = (count: number) => `${count} ${count === 1 ? 'step' : 'steps'}`;

export const STEPS_WORDS: StepsWords = {
  worked: (time, count) => `Worked for ${time} · ${steps(count)}`,
  working: (count) => `Working · ${steps(count)}`,
  count: (count) => steps(count),
  states: { running: 'Running', ok: 'Done', failed: 'Failed', refused: 'Refused' },
  output: (label) => `Output: ${label}`,
  stop: 'Stop',
};

export interface StepsProps {
  steps: Step[];
  depth?: 'full' | 'quiet';
  working?: boolean;
  activity?: string;
  started?: string;
  ended?: string;
  now?: number;
  folded?: boolean;
  open?: string[];
  onFoldedChange?: (folded: boolean) => void;
  onOpenChange?: (open: string[]) => void;
  onStop?: () => void;
  words?: Partial<StepsWords>;
}

function Took({ step, now }: { step: Step; now?: number }) {
  const ms = useElapsed(step.started, step.ended, now);
  return <span data-slot="steps-time">{formatElapsed(ms)}</span>;
}

function Total({
  started,
  ended,
  now,
  words,
  count,
}: {
  started: string;
  ended?: string;
  now?: number;
  words: StepsWords;
  count: number;
}) {
  return <>{words.worked(formatElapsed(useElapsed(started, ended, now)), count)}</>;
}

function StepRow({
  step,
  now,
  words,
  open,
  toggle,
}: {
  step: Step;
  now?: number;
  words: StepsWords;
  open: boolean;
  toggle: () => void;
}) {
  const detailId = useId();
  const parts = (
    <>
      <span data-slot="steps-mark" aria-hidden="true" />
      <span data-slot="steps-label">{step.label}</span>{' '}
      <span data-slot="steps-state">{words.states[step.state]}</span> <Took step={step} now={now} />
    </>
  );
  return (
    <li data-slot="steps-item" data-kind={step.kind} data-state={step.state}>
      {step.detail ? (
        <>
          <button
            type="button"
            data-slot="steps-toggle"
            aria-expanded={open}
            aria-controls={detailId}
            onClick={toggle}
          >
            <ChevronMark />
            {parts}
          </button>
          <pre
            data-slot="steps-detail"
            id={detailId}
            hidden={!open}
            role="region"
            aria-label={words.output(step.label)}
            tabIndex={open ? 0 : undefined}
          >
            {step.detail}
          </pre>
        </>
      ) : (
        <div data-slot="steps-row">{parts}</div>
      )}
    </li>
  );
}

export function Steps(props: StepsProps) {
  const {
    steps: list,
    depth = 'full',
    working = false,
    activity,
    started,
    ended,
    now,
    onStop,
    words,
  } = props;
  const said = useWords('Steps', STEPS_WORDS, words);
  const listId = useId();
  const [foldedHere, setFolded] = useState(true);
  const [openHere, setOpen] = useState<string[]>([]);
  const folded = props.folded ?? (working ? false : foldedHere);
  const open = props.open ?? openHere;
  const running = list.findLast((step) => step.state === 'running');
  const from = started ?? list[0]?.started;
  if (depth === 'quiet') {
    if (working) {
      return (
        <div data-slot="steps" data-depth="quiet" data-state="working">
          <LiveLine
            activity={activity ?? running?.label}
            started={from}
            now={now}
            onStop={onStop}
            words={{ stop: said.stop }}
          />
        </div>
      );
    }
    return (
      <div data-slot="steps" data-depth="quiet" data-state="settled">
        <p data-slot="steps-summary">
          {from ? (
            <Total
              started={from}
              ended={ended ?? list.at(-1)?.ended}
              now={now}
              words={said}
              count={list.length}
            />
          ) : (
            said.count(list.length)
          )}
        </p>
      </div>
    );
  }
  const toggle = (id: string) => {
    const next = open.includes(id) ? open.filter((each) => each !== id) : [...open, id];
    setOpen(next);
    props.onOpenChange?.(next);
  };
  const fold = () => {
    setFolded(!folded);
    props.onFoldedChange?.(!folded);
  };
  return (
    <div data-slot="steps" data-depth="full" data-state={working ? 'working' : 'settled'}>
      {working ? (
        <p data-slot="steps-summary">{said.working(list.length)}</p>
      ) : (
        <button
          type="button"
          data-slot="steps-fold"
          aria-expanded={!folded}
          aria-controls={listId}
          onClick={fold}
        >
          <ChevronMark />
          {from ? (
            <Total
              started={from}
              ended={ended ?? list.at(-1)?.ended}
              now={now}
              words={said}
              count={list.length}
            />
          ) : (
            said.count(list.length)
          )}
        </button>
      )}
      <ol data-slot="steps-list" id={listId} hidden={folded}>
        {list.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            now={now}
            words={said}
            open={open.includes(step.id)}
            toggle={() => toggle(step.id)}
          />
        ))}
      </ol>
      {working && running && (
        <LiveLine
          activity={running.label}
          started={running.started}
          now={now}
          onStop={onStop}
          words={{ stop: said.stop }}
        />
      )}
    </div>
  );
}
