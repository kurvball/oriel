import { useId, useState, type Ref } from 'react';
import type { Ask as AskData } from '../../core/index.ts';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { CodeBlock } from '../code-block/index.ts';
import { Elapsed } from '../elapsed/index.ts';
import { StatusWord } from '../status-word/index.ts';
import { useWords } from '../../primitives/words.tsx';

export interface AskWords {
  risk: string;
  command: string;
  other: string;
  otherLabel: string;
  send: string;
  empty: string;
  waited: (time: string) => string;
  answered: (answer: string, by: string) => string;
  withdrawn: string;
}

export const ASK_WORDS: AskWords = {
  risk: 'Risk',
  command: 'The exact command',
  other: 'Something else',
  otherLabel: 'Your answer, in your words',
  send: 'Send',
  empty: 'Write your answer first.',
  waited: (time) => `waiting ${time}`,
  answered: (answer, by) => `${by} answered: ${answer}`,
  withdrawn: 'This was withdrawn: nothing waits on it now.',
};

export interface AskAnswer {
  choice?: string;
  text?: string;
}

export interface AskProps {
  ask: AskData;
  onAnswer?: (answer: AskAnswer) => void;
  otherOpen?: boolean;
  onOtherOpenChange?: (open: boolean) => void;
  now?: number;
  ref?: Ref<HTMLElement>;
  words?: Partial<AskWords>;
}

export function answerOf(ask: AskData): string | undefined {
  if (!ask.answer) return undefined;
  if (ask.answer.text) return ask.answer.text;
  return ask.choices.find((choice) => choice.id === ask.answer?.choice)?.label ?? ask.answer.choice;
}

const focusField = (field: HTMLTextAreaElement | null) => field?.focus();

export function Ask({ ask, onAnswer, otherOpen, onOtherOpenChange, now, ref, words }: AskProps) {
  const said = useWords('Ask', ASK_WORDS, words);
  const titleId = useId();
  const fieldId = useId();
  const [openHere, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [opened, setOpened] = useState(false);
  const open = otherOpen ?? openHere;
  const toggle = () => {
    setOpen(!open);
    setOpened(!open);
    onOtherOpenChange?.(!open);
  };
  const live = ask.state === 'open';
  return (
    <article
      data-slot="ask"
      data-state={ask.state}
      data-waiting={ask.waiting}
      aria-labelledby={titleId}
      ref={ref}
      tabIndex={-1}
    >
      <header data-slot="ask-header">
        <span data-slot="ask-from" id={titleId}>
          {ask.from}
        </span>
        <StatusWord status={ask.waiting} />
        {live && <Elapsed from={ask.asked} now={now} words={{ running: said.waited }} />}
      </header>
      <p data-slot="ask-says">{ask.says}</p>
      {ask.risk && (
        <p data-slot="ask-risk">
          <span data-slot="ask-risk-word">{said.risk}</span> {ask.risk}
        </p>
      )}
      {ask.command && (
        <div data-slot="ask-command">
          <CodeBlock code={ask.command} language="sh" words={{ label: () => said.command }} />
        </div>
      )}
      {live && (
        <div data-slot="ask-choices">
          {ask.choices.map((choice, index) => (
            <OrielButton
              key={choice.id}
              slot="ask-choice"
              look={index === 0 ? 'primary' : 'plain'}
              data-intent={choice.intent}
              onClick={() => onAnswer?.({ choice: choice.id })}
            >
              {choice.label}
            </OrielButton>
          ))}
          {ask.other && (
            <OrielButton
              slot="ask-other"
              look="quiet"
              aria-expanded={open}
              aria-controls={fieldId}
              onClick={toggle}
            >
              {said.other}
            </OrielButton>
          )}
        </div>
      )}
      {live && ask.other && open && (
        <form
          data-slot="ask-field"
          id={fieldId}
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim() !== '') onAnswer?.({ text: text.trim() });
          }}
        >
          <label data-slot="ask-field-label" htmlFor={`${fieldId}-text`}>
            {said.otherLabel}
          </label>
          <textarea
            data-slot="ask-field-input"
            id={`${fieldId}-text`}
            rows={2}
            ref={opened ? focusField : undefined}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <OrielButton
            slot="ask-send"
            look="primary"
            type="submit"
            reason={text.trim() === '' ? said.empty : undefined}
          >
            {said.send}
          </OrielButton>
        </form>
      )}
      {ask.state === 'answered' && (
        <p data-slot="ask-outcome">{said.answered(answerOf(ask) ?? '', ask.answer?.by ?? '')}</p>
      )}
      {ask.state === 'withdrawn' && <p data-slot="ask-outcome">{said.withdrawn}</p>}
    </article>
  );
}
