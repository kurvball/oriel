import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { EyeMark, LockMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface KeyFieldWords {
  forPart: (part: string) => string;
  savedAs: string;
  key: string;
  show: string;
  empty: string;
  cancel: string;
  save: string;
}

export const KEY_FIELD_WORDS: KeyFieldWords = {
  forPart: (part) => `For ${part}`,
  savedAs: 'Saved as',
  key: 'Key',
  show: 'Show the key',
  empty: 'Paste the key first.',
  cancel: 'Cancel',
  save: 'Save the key',
};

export interface KeyFieldProps {
  name: string;
  part?: string;
  variable?: string;
  where?: ReactNode;
  kept?: string;
  check?: (key: string) => string | undefined;
  refused?: string;
  level?: 2 | 3 | 4 | 5 | 6;
  titleId?: string;
  onSave: (key: string) => void;
  onCancel?: () => void;
  words?: Partial<KeyFieldWords>;
}

export function KeyField({
  name,
  part,
  variable,
  where,
  kept,
  check,
  refused,
  level = 2,
  titleId,
  onSave,
  onCancel,
  words,
}: KeyFieldProps) {
  const said = useWords('KeyField', KEY_FIELD_WORDS, words);
  const ownTitle = useId();
  const fieldId = useId();
  const problemId = useId();
  const keptId = useId();
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(false);
  const [wrong, setWrong] = useState<string>();
  const title = titleId ?? ownTitle;
  const problem = wrong ?? refused;
  const Heading = `h${level}` as const;
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const key = value.trim();
    if (key === '') return;
    const why = check?.(key);
    if (why) {
      setWrong(why);
      return;
    }
    setValue('');
    setShown(false);
    onSave(key);
  };
  return (
    <form
      data-slot="key-field"
      aria-labelledby={title}
      data-refused={problem ? true : undefined}
      onSubmit={save}
    >
      <div data-slot="key-field-head">
        <span data-slot="key-field-mark">
          <LockMark />
        </span>
        <span data-slot="key-field-titles">
          <Heading id={title} data-slot="key-field-title">
            {name}
          </Heading>
          {part && <span data-slot="key-field-for">{said.forPart(part)}</span>}
          {variable && (
            <span data-slot="key-field-variable">
              {said.savedAs} <code>{variable}</code>
            </span>
          )}
        </span>
      </div>
      {where && <div data-slot="key-field-where">{where}</div>}
      <label data-slot="key-field-label" htmlFor={fieldId}>
        {said.key}
      </label>
      <span data-slot="key-field-box">
        <input
          id={fieldId}
          data-slot="key-field-input"
          type={shown ? 'text' : 'password'}
          value={value}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={problem ? true : undefined}
          aria-describedby={
            [problem ? problemId : undefined, kept ? keptId : undefined].filter(Boolean).join(' ') ||
            undefined
          }
          onChange={(event) => {
            setValue(event.target.value);
            setWrong(undefined);
          }}
        />
        <OrielTip content={said.show}>
          <button
            type="button"
            data-slot="key-field-show"
            aria-label={said.show}
            aria-pressed={shown}
            aria-controls={fieldId}
            onClick={() => setShown(!shown)}
          >
            <EyeMark />
          </button>
        </OrielTip>
      </span>
      {problem && (
        <p id={problemId} data-slot="key-field-problem" role="alert">
          {problem}
        </p>
      )}
      {kept && (
        <p id={keptId} data-slot="key-field-kept">
          <LockMark />
          {kept}
        </p>
      )}
      <div data-slot="key-field-actions">
        {onCancel && (
          <OrielButton slot="key-field-cancel" look="quiet" onClick={onCancel}>
            {said.cancel}
          </OrielButton>
        )}
        <OrielButton
          slot="key-field-save"
          look="primary"
          type="submit"
          reason={value.trim() === '' ? said.empty : undefined}
        >
          {said.save}
        </OrielButton>
      </div>
    </form>
  );
}
