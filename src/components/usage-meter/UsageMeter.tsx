import { percentOf } from '../../primitives/share.ts';
import { useWords } from '../../primitives/words.tsx';

export type UsageState = 'under' | 'near' | 'stopped' | 'full';

export interface UsageMeterWords {
  used: (percent: number) => string;
  states: Record<Exclude<UsageState, 'under'>, string>;
  told: (parts: string[]) => string;
}

export const USAGE_METER_WORDS: UsageMeterWords = {
  used: (percent) => `${percent}% used`,
  states: { near: 'Near the limit', stopped: 'Agents have stopped', full: 'Used up' },
  told: (parts) => parts.join('. '),
};

export interface UsageMeterProps {
  value: number;
  label: string;
  valueText?: string;
  mark?: number;
  state?: UsageState;
  words?: Partial<UsageMeterWords>;
}

export function UsageMeter({ value, label, valueText, mark, state = 'under', words }: UsageMeterProps) {
  const said = useWords('UsageMeter', USAGE_METER_WORDS, words);
  const percent = percentOf(value);
  const at = mark !== undefined && Number.isFinite(mark) && mark > 0 && mark < 1 ? mark * 100 : undefined;
  const told =
    valueText || said.told([said.used(percent), ...(state === 'under' ? [] : [said.states[state]])]);
  return (
    <span
      data-slot="usage-meter"
      data-state={state}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={told}
    >
      <svg
        data-slot="usage-meter-bar"
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 100 8"
        preserveAspectRatio="none"
      >
        <rect data-slot="usage-meter-track" x="0" y="0" width="100" height="8" />
        <rect data-slot="usage-meter-fill" x="0" y="0" width={percent} height="8" />
        {at !== undefined && (
          <line data-slot="usage-meter-gap" x1={at} x2={at} y1="0" y2="8" vectorEffect="non-scaling-stroke" />
        )}
        {at !== undefined && (
          <line
            data-slot="usage-meter-mark"
            x1={at}
            x2={at}
            y1="0"
            y2="8"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </span>
  );
}
