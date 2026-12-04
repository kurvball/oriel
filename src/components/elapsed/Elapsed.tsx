import { formatElapsed } from '../../core/index.ts';
import { useElapsed } from '../../primitives/useElapsed.ts';
import { useWords } from '../../primitives/words.tsx';

export interface ElapsedWords {
  running: (time: string) => string;
  finished: (time: string) => string;
}

export const ELAPSED_WORDS: ElapsedWords = {
  running: (time) => time,
  finished: (time) => time,
};

export interface ElapsedProps {
  from: string | number;
  to?: string | number;
  now?: number;
  words?: Partial<ElapsedWords>;
}

const isoDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `PT${hours ? `${hours}H` : ''}${minutes ? `${minutes}M` : ''}${seconds % 60}S`;
};

export function Elapsed({ from, to, now, words }: ElapsedProps) {
  const said = useWords('Elapsed', ELAPSED_WORDS, words);
  const ms = useElapsed(from, to, now);
  const time = formatElapsed(ms);
  return (
    <time
      data-slot="elapsed"
      data-state={to === undefined ? 'running' : 'finished'}
      dateTime={isoDuration(ms)}
      suppressHydrationWarning
    >
      {to === undefined ? said.running(time) : said.finished(time)}
    </time>
  );
}
