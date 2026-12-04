import { useMemo } from 'react';
import { diffParagraphs, type DiffPart } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface ProseDiffWords {
  label: string;
  inserted: string;
  deleted: string;
  unchanged: string;
}

export const PROSE_DIFF_WORDS: ProseDiffWords = {
  label: 'What changed',
  inserted: 'Added: ',
  deleted: 'Removed: ',
  unchanged: 'Nothing changed.',
};

export interface ProseDiffProps {
  before: string;
  after: string;
  words?: Partial<ProseDiffWords>;
}

function Part({ part, words }: { part: DiffPart; words: ProseDiffWords }) {
  if (part.kind === 'same' || (part.kind === 'inserted' && part.text.trim() === '')) return <>{part.text}</>;
  if (part.text.trim() === '') return null;
  if (part.kind === 'inserted') {
    return (
      <ins data-slot="prose-diff-inserted">
        <span data-slot="prose-diff-word">{words.inserted}</span>
        {part.text}
      </ins>
    );
  }
  return (
    <del data-slot="prose-diff-deleted">
      <span data-slot="prose-diff-word">{words.deleted}</span>
      {part.text}
    </del>
  );
}

export function ProseDiff({ before, after, words }: ProseDiffProps) {
  const said = useWords('ProseDiff', PROSE_DIFF_WORDS, words);
  const paragraphs = useMemo(() => diffParagraphs(before, after), [before, after]);
  const changed = paragraphs.some((parts) => parts.some((part) => part.kind !== 'same'));
  return (
    <div data-slot="prose-diff" role="group" aria-label={said.label} data-changed={changed || undefined}>
      {!changed && <p data-slot="prose-diff-unchanged">{said.unchanged}</p>}
      {paragraphs.map((parts, at) => (
        <p key={at} data-slot="prose-diff-paragraph">
          {parts.map((part, index) => (
            <Part key={index} part={part} words={said} />
          ))}
        </p>
      ))}
    </div>
  );
}
