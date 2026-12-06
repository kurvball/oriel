import { useId } from 'react';
import { SpeakerMark, StopMark } from '../../primitives/icons.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useReadAloud } from '../../primitives/useReadAloud.ts';
import { useWords } from '../../primitives/words.tsx';

export type ReadAloudLook = 'icon' | 'words';

export interface ReadAloudButtonWords {
  read: string;
  noVoice: string;
  nothing: string;
}

export const READ_ALOUD_BUTTON_WORDS: ReadAloudButtonWords = {
  read: 'Read aloud',
  noVoice: 'No voice on this device to read it',
  nothing: 'Nothing to read yet',
};

export interface ReadAloudButtonProps {
  text: string;
  lang?: string;
  look?: ReadAloudLook;
  reading?: boolean;
  words?: Partial<ReadAloudButtonWords>;
}

export function ReadAloudButton({ text, lang, look = 'icon', reading, words }: ReadAloudButtonProps) {
  const said = useWords('ReadAloudButton', READ_ALOUD_BUTTON_WORDS, words);
  const aloud = useReadAloud(text, lang);
  const pressed = reading ?? aloud.reading;
  const reasonId = useId();
  const reason = aloud.reading
    ? undefined
    : !aloud.available
      ? said.noVoice
      : text.trim() === ''
        ? said.nothing
        : undefined;
  const button = (
    <button
      type="button"
      data-slot="read-aloud"
      data-look={look}
      data-state={pressed ? 'reading' : 'idle'}
      aria-label={look === 'icon' ? said.read : undefined}
      aria-pressed={pressed}
      aria-disabled={reason !== undefined || undefined}
      aria-describedby={look === 'words' && reason !== undefined ? reasonId : undefined}
      onClick={aloud.reading ? aloud.stop : reason === undefined ? aloud.read : undefined}
    >
      {pressed ? <StopMark /> : <SpeakerMark />}
      {look === 'words' && <span data-slot="read-aloud-words">{said.read}</span>}
    </button>
  );
  if (look === 'icon') {
    return (
      <OrielTip content={reason ?? said.read} look={reason === undefined ? 'label' : 'note'}>
        {button}
      </OrielTip>
    );
  }
  return (
    <>
      {button}
      {reason !== undefined && ' '}
      {reason !== undefined && (
        <span data-slot="read-aloud-reason" data-oriel-reason="" id={reasonId}>
          {reason}
        </span>
      )}
    </>
  );
}
