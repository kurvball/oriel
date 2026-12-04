import type { ReactNode } from 'react';
import { useHost } from '../../primitives/host.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface FigureWords {
  blocked: (alt: string) => string;
}

export const FIGURE_WORDS: FigureWords = {
  blocked: (alt) => `Not loaded: ${alt}`,
};

export interface FigureProps {
  alt: string;
  src?: string;
  caption?: string;
  children?: ReactNode;
  words?: Partial<FigureWords>;
}

export function Figure({ alt, src, caption, children, words }: FigureProps) {
  const said = useWords('Figure', FIGURE_WORDS, words);
  const host = useHost();
  const shown =
    children ?? (src && host.allowImage(src) ? <img data-slot="figure-image" src={src} alt={alt} /> : null);
  return (
    <figure data-slot="figure" data-blocked={shown === null || undefined}>
      {shown ?? (
        <p data-slot="figure-blocked" role="img" aria-label={alt}>
          {said.blocked(alt)}
        </p>
      )}
      {caption && <figcaption data-slot="figure-caption">{caption}</figcaption>}
    </figure>
  );
}
