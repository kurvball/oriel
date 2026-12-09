import { clockOf } from '../../primitives/clock.ts';
import { ClearedMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface ThreadClearedWords {
  cleared: (time: string) => string;
  clearedHere: (time: string) => string;
  kept: (who: string) => string;
  show: string;
  hide: string;
  line: (time: string) => string;
  time: (at: string) => string;
}

export const THREAD_CLEARED_WORDS: ThreadClearedWords = {
  cleared: (time) => `You cleared the conversation at ${time}.`,
  clearedHere: (time) => `You cleared the conversation here, at ${time}.`,
  kept: (who) => `${who} still has all of it.`,
  show: 'Show it again',
  hide: 'Hide it again',
  line: (time) => `Cleared at ${time}`,
  time: clockOf,
};

export interface ThreadClearedProps {
  at: string;
  who?: string;
  latest?: boolean;
  revealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  words?: Partial<ThreadClearedWords>;
}

export function ThreadCleared({
  at,
  who,
  latest = true,
  revealed = false,
  onRevealedChange,
  words,
}: ThreadClearedProps) {
  const said = useWords('ThreadCleared', THREAD_CLEARED_WORDS, words);
  const time = said.time(at);
  if (!latest)
    return (
      <div data-slot="thread-cleared-line" role="separator" aria-label={said.line(time)}>
        <span data-slot="thread-cleared-line-label">{said.line(time)}</span>
      </div>
    );
  return (
    <div data-slot="thread-cleared" data-revealed={revealed || undefined}>
      <span data-slot="thread-cleared-mark">
        <ClearedMark />
      </span>
      <p data-slot="thread-cleared-words">
        {revealed ? said.clearedHere(time) : said.cleared(time)}
        {who && (
          <>
            {' '}
            <span data-slot="thread-cleared-kept">{said.kept(who)}</span>
          </>
        )}
      </p>
      {onRevealedChange && (
        <OrielButton slot="thread-cleared-toggle" look="quiet" onClick={() => onRevealedChange(!revealed)}>
          {revealed ? said.hide : said.show}
        </OrielButton>
      )}
    </div>
  );
}
