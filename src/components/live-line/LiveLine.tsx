import { formatElapsed } from '../../core/index.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useElapsed } from '../../primitives/useElapsed.ts';
import { useMountedText } from '../../primitives/useMountedText.ts';
import { useWords } from '../../primitives/words.tsx';

export interface LiveLineWords {
  working: string;
  waiting: string;
  stop: string;
  elapsed: (time: string) => string;
}

export const LIVE_LINE_WORDS: LiveLineWords = {
  working: 'Working…',
  waiting: 'Waiting on you',
  stop: 'Stop',
  elapsed: (time) => `${time} so far`,
};

export interface LiveLineProps {
  activity?: string;
  state?: 'working' | 'waiting';
  started?: string | number;
  now?: number;
  onStop?: () => void;
  words?: Partial<LiveLineWords>;
}

function Elapsed({ started, now, words }: { started: string | number; now?: number; words: LiveLineWords }) {
  const time = formatElapsed(useElapsed(started, undefined, now));
  return (
    <span
      data-slot="live-line-elapsed"
      role="timer"
      aria-label={words.elapsed(time)}
      suppressHydrationWarning
    >
      {time}
    </span>
  );
}

export function LiveLine({ activity, state = 'working', started, now, onStop, words }: LiveLineProps) {
  const said = useWords('LiveLine', LIVE_LINE_WORDS, words);
  const line = useMountedText(activity ?? (state === 'waiting' ? said.waiting : said.working));
  return (
    <div data-slot="live-line" data-state={state}>
      <span data-slot="live-line-mark" aria-hidden="true" />
      <output data-slot="live-line-activity">{line}</output>
      {started !== undefined && <Elapsed started={started} now={now} words={said} />}
      {onStop && (
        <OrielButton slot="live-line-stop" look="quiet" onClick={onStop}>
          {said.stop}
        </OrielButton>
      )}
    </div>
  );
}
