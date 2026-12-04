import type { ReactNode } from 'react';
import type { CalloutTone } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface CalloutWords {
  tones: Record<CalloutTone, string>;
}

export const CALLOUT_WORDS: CalloutWords = {
  tones: { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution' },
};

export interface CalloutProps {
  tone?: CalloutTone;
  title?: string;
  children: ReactNode;
  words?: Partial<CalloutWords>;
}

export function Callout({ tone = 'note', title, children, words }: CalloutProps) {
  const said = useWords('Callout', CALLOUT_WORDS, words);
  return (
    <div data-slot="callout" data-tone={tone} role="note">
      <p data-slot="callout-title">{title ?? said.tones[tone]}</p>
      <div data-slot="callout-body">{children}</div>
    </div>
  );
}
