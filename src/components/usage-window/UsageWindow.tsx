import { AlertMark } from '../../primitives/icons.tsx';
import { percentOf } from '../../primitives/share.ts';
import { useWords } from '../../primitives/words.tsx';
import { UsageMeter, type UsageState } from '../usage-meter/index.ts';

export interface UsageWindowWords {
  used: (percent: number) => string;
  stop: (percent: number) => string;
  kept: (percent: number) => string;
  states: Record<Exclude<UsageState, 'under'>, string>;
  apart: string;
}

export const USAGE_WINDOW_WORDS: UsageWindowWords = {
  used: (percent) => `${percent}% used`,
  stop: (percent) => `Agents stop at ${percent}%`,
  kept: (percent) => `${percent}% kept for you`,
  states: { near: 'Near the limit', stopped: 'Agents have stopped', full: 'Used up' },
  apart: ' · ',
};

export interface UsageWindowProps {
  name: string;
  used: number;
  resets?: string;
  stop?: number;
  near?: number;
  words?: Partial<UsageWindowWords>;
}

const stopOf = (stop: number | undefined) => {
  if (stop === undefined || !Number.isFinite(stop)) return undefined;
  const percent = Math.round(stop * 100);
  return percent > 0 && percent < 100 ? percent : undefined;
};

export function stateOfUsage(used: number, stop?: number, near = 0.85): UsageState {
  const percent = percentOf(used);
  const limit = stopOf(stop) ?? 100;
  const share = Number.isFinite(near) && near > 0 && near <= 1 ? near : 0.85;
  if (percent >= 100) return 'full';
  if (limit < 100 && percent >= limit) return 'stopped';
  if (percent >= Math.max(1, Math.round(limit * share))) return 'near';
  return 'under';
}

export function UsageWindow({ name, used, resets, stop, near = 0.85, words }: UsageWindowProps) {
  const said = useWords('UsageWindow', USAGE_WINDOW_WORDS, words);
  const percent = percentOf(used);
  const limit = stopOf(stop);
  const state = stateOfUsage(used, stop, near);
  const parts = [
    resets,
    limit === undefined ? undefined : said.stop(limit),
    limit === undefined ? undefined : said.kept(100 - limit),
  ].filter((part): part is string => Boolean(part));
  return (
    <div data-slot="usage-window" data-state={state}>
      <div data-slot="usage-window-head">
        <span data-slot="usage-window-name">{name}</span>{' '}
        <span data-slot="usage-window-used">{said.used(percent)}</span>
      </div>
      <UsageMeter
        value={percent / 100}
        label={name}
        valueText={said.used(percent)}
        mark={limit === undefined ? undefined : limit / 100}
        state={state}
      />
      {state !== 'under' && ' '}
      {state !== 'under' && (
        <p data-slot="usage-window-state">
          <AlertMark />
          {said.states[state]}
        </p>
      )}
      {parts.length > 0 && ' '}
      {parts.length > 0 && <p data-slot="usage-window-says">{parts.join(said.apart)}</p>}
    </div>
  );
}
