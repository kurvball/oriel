import type { Attention } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export type WorkKind = 'fix' | 'spike';

export interface AttentionMarkWords {
  attention: Record<Exclude<Attention, 'none'>, string>;
  kinds: Record<WorkKind, string>;
  spoken: (kind: string | undefined, attention: string | undefined) => string;
}

export const ATTENTION_MARK_WORDS: AttentionMarkWords = {
  attention: { needs: 'Needs you', running: 'At work', new: 'New since you last opened it' },
  kinds: { fix: 'A quick fix', spike: 'A spike' },
  spoken: (kind, attention) => [kind, attention].filter(Boolean).join('. '),
};

export interface AttentionMarkProps {
  attention: Attention;
  kind?: WorkKind;
  spoken?: boolean;
  words?: Partial<AttentionMarkWords>;
}

const SHAPES: Record<WorkKind, { viewBox: string; path: string }> = {
  fix: { viewBox: '0 0 11 7', path: 'M.5 .5h10v6h-10z' },
  spike: { viewBox: '0 0 8 12', path: 'M.5 .5h7L4 11z' },
};

export function AttentionMark({ attention, kind, spoken = false, words }: AttentionMarkProps) {
  const said = useWords('AttentionMark', ATTENTION_MARK_WORDS, words);
  if (attention === 'none' && kind === undefined) return null;
  const shape = kind === undefined ? undefined : SHAPES[kind];
  return (
    <span data-slot="attention-mark" data-attention={attention} data-kind={kind}>
      {shape ? (
        <span data-slot="attention-mark-shape" aria-hidden="true">
          <svg viewBox={shape.viewBox} focusable="false">
            <path d={shape.path} />
          </svg>
        </span>
      ) : (
        <span data-slot="attention-mark-dot" aria-hidden="true" />
      )}
      {spoken && (
        <span data-oriel-hidden="">
          {said.spoken(
            kind === undefined ? undefined : said.kinds[kind],
            attention === 'none' ? undefined : said.attention[attention],
          )}
        </span>
      )}
    </span>
  );
}
