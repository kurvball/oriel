import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { CloseMark, PlusMark, ReplyMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import type { MenuItem } from '../../primitives/host.tsx';
import { OrielMenu, OrielTip } from '../../primitives/popups.tsx';
import { scrollNearest } from '../../primitives/useFocus.ts';
import { useWords } from '../../primitives/words.tsx';

export interface ComposerCommand {
  name: string;
  does: string;
  group?: string;
}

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
  commands: string;
  noCommand: string;
  add: string;
  replyingTo: string;
  unreply: string;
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
  commands: 'Commands',
  noCommand: 'No command matches',
  add: 'Add files and more',
  replyingTo: 'Replying to: ',
  unreply: 'Don’t reply to this',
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
  commands?: ComposerCommand[];
  reply?: string;
  onUnreply?: () => void;
  add?: MenuItem[];
  live?: ReactNode;
  words?: Partial<ComposerWords>;
}

export function matchCommands(commands: ComposerCommand[], query: string): ComposerCommand[] {
  const wanted = query.toLowerCase();
  const starts = commands.filter((command) => command.name.toLowerCase().startsWith(wanted));
  const holds = commands.filter(
    (command) =>
      !starts.includes(command) &&
      (command.name.toLowerCase().includes(wanted) ||
        command.does
          .toLowerCase()
          .split(/[^\p{L}\p{N}']+/u)
          .some((word) => word.startsWith(wanted))),
  );
  const groups = [...new Set(commands.map((command) => command.group ?? ''))];
  return [...starts, ...holds].sort((a, b) => groups.indexOf(a.group ?? '') - groups.indexOf(b.group ?? ''));
}

const SLASH = /^\/(\S*)$/;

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
    commands = [],
    reply,
    onUnreply,
    add = [],
    live,
  } = props;
  const said = useWords('Composer', COMPOSER_WORDS, props.words);
  const [draft, setDraft] = useState(props.defaultValue ?? '');
  const [pointed, setPointed] = useState({ query: '', at: 0 });
  const [dismissed, setDismissed] = useState<string>();
  const text = props.value ?? draft;
  const inputId = useId();
  const listId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const keysId = useId();
  const change = (next: string) => {
    setDraft(next);
    setDismissed(undefined);
    setPointed({ query: '', at: 0 });
    onChange?.(next);
  };
  const slash = commands.length > 0 && !editor ? SLASH.exec(text) : null;
  const query = slash?.[1] ?? '';
  const listed = slash !== null && dismissed !== text;
  const matches = listed ? matchCommands(commands, query) : [];
  const active = pointed.query === query ? Math.min(pointed.at, Math.max(matches.length - 1, 0)) : 0;
  const current = matches[active];
  const optionId = (index: number) => `${listId}-${index}`;
  const choose = (command: ComposerCommand) => {
    change(`/${command.name} `);
    input.current?.focus();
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
  const listKeys = (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (!listed) return false;
    if (event.key === 'Escape') {
      setDismissed(text);
      return true;
    }
    if (matches.length === 0) return false;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setPointed({ query, at: (active + step + matches.length) % matches.length });
      return true;
    }
    const plain = !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;
    if ((event.key === 'Enter' || event.key === 'Tab') && plain) {
      if (current) choose(current);
      return true;
    }
    return false;
  };
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (listKeys(event)) {
      event.preventDefault();
      return;
    }
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    if (event.altKey) submit('queue');
    else if (event.metaKey || event.ctrlKey) submit('send');
    else submit(queues ? 'queue' : 'send');
  };
  const groups = [...new Set(matches.map((command) => command.group ?? ''))];
  const option = (command: ComposerCommand) => {
    const index = matches.indexOf(command);
    return (
      <div
        key={command.name}
        ref={index === active ? scrollNearest : undefined}
        id={optionId(index)}
        role="option"
        tabIndex={-1}
        aria-selected={index === active}
        data-slot="composer-command"
        onMouseMove={() => index !== active && setPointed({ query, at: index })}
        onMouseDown={(event) => {
          event.preventDefault();
          choose(command);
        }}
      >
        <span data-slot="composer-command-name">/{command.name}</span>
        <span data-slot="composer-command-does">{command.does}</span>
      </div>
    );
  };
  return (
    <div data-slot="composer" data-state={working ? 'working' : 'idle'}>
      {commands.length > 0 && !editor && (
        <p data-slot="composer-commands-none" role="status">
          {listed && matches.length === 0 ? said.noCommand : null}
        </p>
      )}
      {matches.length > 0 && (
        <div
          data-slot="composer-commands"
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={said.commands}
          onMouseDown={(event) => event.preventDefault()}
        >
          {groups.map((group, at) => {
            const options = matches.filter((command) => (command.group ?? '') === group);
            if (!group) return options.map(option);
            const groupId = `${listId}-group-${at}`;
            return (
              <div key={group} role="group" data-slot="composer-commands-group" aria-labelledby={groupId}>
                <div id={groupId} data-slot="composer-commands-group-name">
                  {group}
                </div>
                {options.map(option)}
              </div>
            );
          })}
        </div>
      )}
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
      {reply !== undefined && (
        <div data-slot="composer-reply">
          <ReplyMark />
          <span data-slot="composer-reply-text">
            <span data-oriel-hidden="">{said.replyingTo}</span>
            {reply}
          </span>
          {onUnreply && (
            <OrielButton
              slot="composer-unreply"
              look="quiet"
              aria-label={said.unreply}
              onClick={() => {
                onUnreply();
                input.current?.focus();
              }}
            >
              <CloseMark />
            </OrielButton>
          )}
        </div>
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
            {...(commands.length > 0 && {
              'aria-autocomplete': 'list' as const,
              'aria-controls': matches.length > 0 ? listId : undefined,
              'aria-activedescendant': current ? optionId(active) : undefined,
            })}
            onChange={(event) => change(event.target.value)}
            onKeyDown={keyDown}
            onBlur={() => listed && setDismissed(text)}
          />
        )}
      </div>
      <div data-slot="composer-bar">
        {add.length > 0 && (
          <span data-slot="composer-add">
            <OrielMenu
              side="top"
              align="start"
              trigger={
                <OrielTip content={said.add}>
                  <button type="button" data-slot="composer-add-button" aria-label={said.add}>
                    <PlusMark />
                  </button>
                </OrielTip>
              }
              groups={[{ items: add }]}
            />
          </span>
        )}
        {live && <span data-slot="composer-live">{live}</span>}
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
