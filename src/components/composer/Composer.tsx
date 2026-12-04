import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { CloseMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface ComposerWords {
  label: string;
  placeholder: string;
  send: string;
  queue: string;
  stop: string;
  empty: string;
  keys: string;
  keysNoQueue: string;
  queued: (count: number) => string;
  unqueue: (text: string) => string;
}

const short = (text: string) => (text.length > 40 ? `${text.slice(0, 39)}…` : text);

export const COMPOSER_WORDS: ComposerWords = {
  label: 'Message',
  placeholder: 'Ask, or say what to do next',
  send: 'Send',
  queue: 'Queue',
  stop: 'Stop',
  empty: 'Write a message first.',
  keys: 'Enter sends, Shift+Enter adds a line, Alt+Enter queues.',
  keysNoQueue: 'Enter sends, Shift+Enter adds a line.',
  queued: (count) => `${count} queued`,
  unqueue: (text) => `Remove “${short(text)}” from the queue`,
};

export interface ComposerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSend?: (text: string) => void;
  onQueue?: (text: string) => void;
  onStop?: () => void;
  working?: boolean;
  queued?: string[];
  onUnqueue?: (index: number) => void;
  attachments?: ReactNode;
  unavailable?: string;
  editor?: ReactNode;
  words?: Partial<ComposerWords>;
}

export function Composer(props: ComposerProps) {
  const {
    onChange,
    onSend,
    onQueue,
    onStop,
    working = false,
    queued = [],
    onUnqueue,
    attachments,
    unavailable,
    editor,
  } = props;
  const said = useWords('Composer', COMPOSER_WORDS, props.words);
  const [draft, setDraft] = useState(props.defaultValue ?? '');
  const text = props.value ?? draft;
  const inputId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const keysId = useId();
  const change = (next: string) => {
    setDraft(next);
    onChange?.(next);
  };
  const empty = text.trim() === '';
  const queues = working && onQueue !== undefined;
  const reason = unavailable ?? (empty ? said.empty : undefined);
  const submit = (how: 'send' | 'queue') => {
    if (reason !== undefined) return;
    if (how === 'queue' && onQueue) onQueue(text.trim());
    else onSend?.(text.trim());
    change('');
  };
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229)
      return;
    event.preventDefault();
    if (event.altKey) submit('queue');
    else if (event.metaKey || event.ctrlKey) submit('send');
    else submit(queues ? 'queue' : 'send');
  };
  return (
    <div data-slot="composer" data-state={working ? 'working' : 'idle'}>
      {queued.length > 0 && (
        <ol data-slot="composer-queue" aria-label={said.queued(queued.length)}>
          {queued.map((item, index) => (
            <li key={`${index}:${item}`} data-slot="composer-queued">
              <span data-slot="composer-queued-text">{item}</span>
              {onUnqueue && (
                <OrielButton
                  slot="composer-unqueue"
                  look="quiet"
                  aria-label={said.unqueue(item)}
                  onClick={() => {
                    onUnqueue(index);
                    input.current?.focus();
                  }}
                >
                  <CloseMark />
                </OrielButton>
              )}
            </li>
          ))}
        </ol>
      )}
      {attachments && <div data-slot="composer-attachments">{attachments}</div>}
      <div data-slot="composer-field">
        {!editor && (
          <label data-slot="composer-label" htmlFor={inputId}>
            {said.label}
          </label>
        )}
        {editor ?? (
          <textarea
            data-slot="composer-input"
            ref={input}
            id={inputId}
            rows={2}
            value={text}
            placeholder={said.placeholder}
            aria-describedby={keysId}
            onChange={(event) => change(event.target.value)}
            onKeyDown={keyDown}
          />
        )}
      </div>
      <div data-slot="composer-bar">
        <span data-slot="composer-keys" id={keysId}>
          {onQueue ? said.keys : said.keysNoQueue}
        </span>
        {working && onStop && (
          <OrielButton slot="composer-stop" look="danger" onClick={onStop}>
            {said.stop}
          </OrielButton>
        )}
        <OrielButton
          slot="composer-send"
          look="primary"
          reason={reason}
          onClick={() => submit(queues ? 'queue' : 'send')}
        >
          {queues ? said.queue : said.send}
        </OrielButton>
      </div>
    </div>
  );
}
