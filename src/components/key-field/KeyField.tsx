import { useCallback, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { EyeMark, LockMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useFocusOnChange } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';

export interface KeyFieldWords {
  forPart: (part: string) => string;
  savedAs: string;
  key: string;
  show: string;
  empty: string;
  saving: string;
  failed: string;
  cancel: string;
  save: string;
}

export const KEY_FIELD_WORDS: KeyFieldWords = {
  forPart: (part) => `For ${part}`,
  savedAs: 'Saved as',
  key: 'Key',
  show: 'Show the key',
  empty: 'Paste the key first.',
  saving: 'Saving the key',
  failed: 'The key couldn’t be saved. Try again.',
  cancel: 'Cancel',
  save: 'Save the key',
};

export type KeyRefusal = string | undefined | void;

export interface KeyFieldProps {
  name: string;
  part?: string;
  variable?: string;
  where?: ReactNode;
  kept?: ReactNode;
  check?: (key: string) => string | undefined;
  unavailable?: string;
  level?: 2 | 3 | 4 | 5 | 6;
  titleId?: string;
  onSave: (key: string) => KeyRefusal | Promise<KeyRefusal>;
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
  unavailable,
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
  const field = useRef<HTMLInputElement | null>(null);
  const attempt = useRef(0);
  const blocked = unavailable || undefined;
  const [filled, setFilled] = useState(false);
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wrong, setWrong] = useState<{ why: string; at: number }>();
  const focusOnRefusal = useFocusOnChange(wrong ? String(wrong.at) : undefined);
  const setField = useCallback(
    (element: HTMLInputElement | null) => {
      field.current = element;
      focusOnRefusal(element);
    },
    [focusOnRefusal],
  );
  const Heading = `h${level}` as const;
  const refuse = (why: string) => setWrong({ why, at: (wrong?.at ?? 0) + 1 });
  const forget = () => {
    if (field.current) field.current.value = '';
    setFilled(false);
    setShown(false);
    setWrong(undefined);
  };
  const settle = (mine: number) => (why: KeyRefusal) => {
    if (mine !== attempt.current) return;
    setSaving(false);
    if (typeof why === 'string' && why !== '') refuse(why);
    else forget();
  };
  const checked = (key: string) => {
    try {
      return check?.(key);
    } catch {
      return said.failed;
    }
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const key = field.current?.value.trim() ?? '';
    if (key === '' || saving || blocked) return;
    const why = checked(key);
    if (why) {
      refuse(why);
      return;
    }
    attempt.current += 1;
    const done = settle(attempt.current);
    setSaving(true);
    setWrong(undefined);
    Promise.resolve()
      .then(() => onSave(key))
      .then(done, () => done(said.failed));
  };
  const cancel = () => {
    attempt.current += 1;
    setSaving(false);
    forget();
    onCancel?.();
  };
  const reason = blocked ?? (saving ? said.saving : filled ? undefined : said.empty);
  return (
    <form
      data-slot="key-field"
      aria-labelledby={titleId ? undefined : ownTitle}
      aria-busy={saving || undefined}
      data-refused={wrong ? true : undefined}
      onSubmit={save}
    >
      <div data-slot="key-field-head">
        <span data-slot="key-field-mark">
          <LockMark />
        </span>
        <div data-slot="key-field-titles">
          <Heading id={titleId ?? ownTitle} data-slot="key-field-title">
            {name}
          </Heading>
          {part && <span data-slot="key-field-for">{said.forPart(part)}</span>}
          {variable && (
            <span data-slot="key-field-variable">
              {said.savedAs} <code>{variable}</code>
            </span>
          )}
        </div>
      </div>
      {where && <div data-slot="key-field-where">{where}</div>}
      <label data-slot="key-field-label" htmlFor={fieldId}>
        {said.key}
      </label>
      <span data-slot="key-field-box">
        <input
          ref={setField}
          id={fieldId}
          data-slot="key-field-input"
          type={shown ? 'text' : 'password'}
          defaultValue=""
          readOnly={saving}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore=""
          data-lpignore="true"
          data-bwignore=""
          data-form-type="other"
          aria-invalid={wrong ? true : undefined}
          aria-describedby={
            [wrong ? problemId : undefined, kept ? keptId : undefined].filter(Boolean).join(' ') || undefined
          }
          onChange={(event) => {
            setFilled(event.target.value.trim() !== '');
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
      {wrong && (
        <p key={wrong.at} id={problemId} data-slot="key-field-problem" role="alert">
          {wrong.why}
        </p>
      )}
      {kept && (
        <p id={keptId} data-slot="key-field-kept">
          <LockMark />
          <span>{kept}</span>
        </p>
      )}
      <div data-slot="key-field-actions">
        {onCancel && (
          <OrielButton slot="key-field-cancel" look="quiet" onClick={cancel}>
            {said.cancel}
          </OrielButton>
        )}
        <OrielButton slot="key-field-save" look="primary" type="submit" reason={reason}>
          {said.save}
        </OrielButton>
      </div>
    </form>
  );
}
