import { useId, useState, type FormEvent } from 'react';
import { CheckMark, CloseMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useFocusOnChange } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';
import type { TryMode } from '../try-frame/index.ts';

export interface TryRecord {
  works: boolean;
  note: string;
  mode?: TryMode;
  at: string;
  person?: string;
}

export interface TryAnswerGiven {
  works: boolean;
  note: string;
}

export type TryRefusal = string | undefined | void;

export interface TryAnswerWords {
  label: string;
  question: string;
  works: string;
  doesnt: string;
  note: string;
  save: string;
  choose: string;
  saving: string;
  failed: string;
  earlier: string;
  modes: Record<TryMode, string>;
  when: (at: string) => string;
  by: (person: string) => string;
}

const WHEN = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const TRY_ANSWER_WORDS: TryAnswerWords = {
  label: 'Your try',
  question: 'Did it work?',
  works: 'Works',
  doesnt: 'Doesn’t work',
  note: 'What you saw',
  save: 'Save',
  choose: 'Say whether it works first.',
  saving: 'Saving',
  failed: 'Your try couldn’t be saved. Try again.',
  earlier: 'Earlier tries',
  modes: { base: 'on the base', head: 'on the head', diff: 'on what changed' },
  when: (at) => {
    const date = new Date(at);
    return Number.isNaN(date.getTime()) ? at : WHEN.format(date);
  },
  by: (person) => `by ${person}`,
};

export interface TryAnswerProps {
  tries?: TryRecord[];
  onAnswer: (answer: TryAnswerGiven) => TryRefusal | Promise<TryRefusal>;
  unavailable?: string;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<TryAnswerWords>;
}

export function TryAnswer({ tries = [], onAnswer, unavailable, level = 3, words }: TryAnswerProps) {
  const said = useWords('TryAnswer', TRY_ANSWER_WORDS, words);
  const id = useId();
  const [works, setWorks] = useState<boolean | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [wrong, setWrong] = useState<{ why: string; at: number }>();
  const blocked = unavailable || undefined;
  const focusOnRefusal = useFocusOnChange(wrong ? String(wrong.at) : undefined);
  const settle = (why: TryRefusal) => {
    setSaving(false);
    if (typeof why === 'string' && why !== '') {
      setWrong({ why, at: (wrong?.at ?? 0) + 1 });
      return;
    }
    setWorks(null);
    setNote('');
    setWrong(undefined);
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (works === null || saving || blocked) return;
    const given = { works, note: note.trim() };
    setSaving(true);
    setWrong(undefined);
    Promise.resolve()
      .then(() => onAnswer(given))
      .then(settle, () => settle(said.failed));
  };
  const choice = (value: boolean) => (
    <button
      type="button"
      data-slot="try-answer-choice"
      data-works={value}
      aria-pressed={works === value}
      aria-disabled={saving || undefined}
      onClick={() => {
        if (saving) return;
        setWorks(value);
        setWrong(undefined);
      }}
    >
      {value ? <CheckMark /> : <CloseMark />}
      {value ? said.works : said.doesnt}
    </button>
  );
  const Heading = `h${level}` as const;
  const reason = blocked ?? (saving ? said.saving : works === null ? said.choose : undefined);
  return (
    <section data-slot="try-answer" aria-label={said.label}>
      <form data-slot="try-answer-form" aria-busy={saving || undefined} onSubmit={save}>
        <div role="group" data-slot="try-answer-choices" aria-labelledby={`${id}-question`}>
          <span id={`${id}-question`} data-slot="try-answer-question">
            {said.question}
          </span>
          {choice(true)}
          {choice(false)}
        </div>
        <label data-slot="try-answer-note-label" htmlFor={`${id}-note`}>
          {said.note}
        </label>
        <textarea
          ref={focusOnRefusal}
          id={`${id}-note`}
          data-slot="try-answer-note"
          rows={2}
          value={note}
          readOnly={saving}
          aria-invalid={wrong ? true : undefined}
          aria-describedby={wrong ? `${id}-wrong` : undefined}
          onChange={(event) => {
            setNote(event.target.value);
            setWrong(undefined);
          }}
        />
        {wrong && (
          <p key={wrong.at} id={`${id}-wrong`} data-slot="try-answer-problem" role="alert">
            {wrong.why}
          </p>
        )}
        <div data-slot="try-answer-actions">
          <OrielButton slot="try-answer-save" look="primary" type="submit" reason={reason}>
            {said.save}
          </OrielButton>
        </div>
      </form>
      {tries.length > 0 && (
        <>
          <Heading data-slot="try-answer-earlier-label" id={`${id}-earlier`}>
            {said.earlier}
          </Heading>
          <ul data-slot="try-answer-earlier" aria-labelledby={`${id}-earlier`}>
            {tries.map((each, at) => (
              <li key={`${each.at}:${tries.length - at}`} data-slot="try-answer-try" data-works={each.works}>
                <span data-slot="try-answer-said">
                  {each.works ? <CheckMark /> : <CloseMark />}
                  {each.works ? said.works : said.doesnt}
                </span>
                {each.mode && ' '}
                {each.mode && <span data-slot="try-answer-mode">{said.modes[each.mode]}</span>}
                {each.note && ' '}
                {each.note && <q data-slot="try-answer-what">{each.note}</q>}{' '}
                <time data-slot="try-answer-when" dateTime={each.at}>
                  {said.when(each.at)}
                </time>
                {each.person && ' '}
                {each.person && <span data-slot="try-answer-who">{said.by(each.person)}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
