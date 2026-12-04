import { usePacedText } from '../../primitives/usePacedText.ts';
import { Markdown, type MarkdownProfile } from '../markdown/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface StreamingTextWords {
  waiting: string;
}

export const STREAMING_TEXT_WORDS: StreamingTextWords = { waiting: 'Thinking…' };

export interface StreamingTextProps {
  text: string;
  streaming?: boolean;
  paced?: boolean;
  markdown?: MarkdownProfile | false;
  words?: Partial<StreamingTextWords>;
}

export function StreamingText({
  text,
  streaming = false,
  paced = true,
  markdown = 'safe',
  words,
}: StreamingTextProps) {
  const said = useWords('StreamingText', STREAMING_TEXT_WORDS, words);
  const shown = usePacedText(text, { paced: paced && streaming });
  const waiting = streaming && shown === '';
  return (
    <div
      data-slot="streaming-text"
      data-state={streaming ? 'streaming' : 'settled'}
      aria-busy={streaming || undefined}
    >
      {waiting ? (
        <p data-slot="streaming-text-waiting">{said.waiting}</p>
      ) : markdown === false ? (
        <p data-slot="streaming-text-plain">{shown}</p>
      ) : (
        <Markdown text={shown} profile={markdown} streaming={streaming} />
      )}
      {streaming && !waiting && <span data-slot="streaming-text-caret" aria-hidden="true" />}
    </div>
  );
}
