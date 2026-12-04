import type { ReactNode } from 'react';
import { useWords } from '../../primitives/words.tsx';

export interface QuoteWords {
  from: (source: string) => string;
}

export const QUOTE_WORDS: QuoteWords = {
  from: (source) => `— ${source}`,
};

export interface QuoteProps {
  children: ReactNode;
  source?: string;
  run?: string;
  onOpenRun?: (run: string) => void;
  words?: Partial<QuoteWords>;
}

export function Quote({ children, source, run, onOpenRun, words }: QuoteProps) {
  const said = useWords('Quote', QUOTE_WORDS, words);
  return (
    <figure data-slot="quote">
      <blockquote data-slot="quote-text">{children}</blockquote>
      {source && (
        <figcaption data-slot="quote-source">
          {run && onOpenRun ? (
            <button type="button" data-slot="quote-run" onClick={() => onOpenRun(run)}>
              {said.from(source)}
            </button>
          ) : (
            said.from(source)
          )}
        </figcaption>
      )}
    </figure>
  );
}
