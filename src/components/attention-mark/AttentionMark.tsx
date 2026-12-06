import type { Attention } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface AttentionMarkWords {
  attention: Record<Exclude<Attention, 'none'>, string>;
}

export const ATTENTION_MARK_WORDS: AttentionMarkWords = {
  attention: { needs: 'Needs you', running: 'At work', new: 'New since you last opened it' },
};

export interface AttentionMarkProps {
  attention: Attention;
  spoken?: boolean;
  words?: Partial<AttentionMarkWords>;
}

export function AttentionMark({ attention, spoken = false, words }: AttentionMarkProps) {
  const said = useWords('AttentionMark', ATTENTION_MARK_WORDS, words);
  if (attention === 'none') return null;
  return (
    <span data-slot="attention-mark" data-attention={attention}>
      <span data-slot="attention-mark-dot" aria-hidden="true" />
      {spoken && <span data-oriel-hidden="">{said.attention[attention]}</span>}
    </span>
  );
}
