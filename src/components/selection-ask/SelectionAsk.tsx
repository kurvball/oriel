import { Popover } from '@base-ui/react/popover';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useHost } from '../../primitives/host.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useSelection, type Selected } from '../../primitives/useSelection.ts';
import { useWords } from '../../primitives/words.tsx';

export interface SelectionAskWords {
  ask: string;
  label: string;
  placeholder: string;
  send: string;
  empty: string;
  opened: string;
  quote: (text: string) => string;
}

export const SELECTION_ASK_WORDS: SelectionAskWords = {
  ask: 'Ask about this',
  label: 'Your question about the selected words',
  placeholder: 'What do you want to know?',
  send: 'Ask',
  empty: 'Write your question first.',
  opened: 'You can ask about the selected words: the question field follows the text.',
  quote: (text) => `“${text.length > 120 ? `${text.slice(0, 119)}…` : text}”`,
};

export interface SelectionAskProps {
  children: ReactNode;
  selection?: Selected | null;
  onAsk: (text: string, question: string) => void;
  onClose?: () => void;
  words?: Partial<SelectionAskWords>;
}

function anchorOf(selected: Selected) {
  const { top, left, width, height } = selected.rect;
  const fixed = DOMRect.fromRect({ x: left, y: top, width, height });
  return {
    getBoundingClientRect: () => {
      const live = selected.range?.getBoundingClientRect();
      return live && (live.width > 0 || live.height > 0) ? live : fixed;
    },
  };
}

export function SelectionAsk({ children, selection, onAsk, onClose, words }: SelectionAskProps) {
  const said = useWords('SelectionAsk', SELECTION_ASK_WORDS, words);
  const host = useHost();
  const area = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const found = useSelection(area, { keep: popup });
  const selected = selection === undefined ? found.selected : selection;
  const [question, setQuestion] = useState('');
  const anchor = useMemo(() => (selected ? anchorOf(selected) : null), [selected]);
  const close = () => {
    setQuestion('');
    found.clear();
    onClose?.();
  };
  return (
    <div data-slot="selection-ask" ref={area}>
      {children}
      <span data-slot="selection-ask-status" data-oriel-hidden="" role="status">
        {selected ? said.opened : ''}
      </span>
      <Popover.Root
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <Popover.Portal container={host.portal ?? area}>
          <Popover.Positioner anchor={anchor} side="top" sideOffset={8}>
            <Popover.Popup data-slot="selection-ask-popup" ref={popup} initialFocus={false}>
              <Popover.Title data-slot="selection-ask-title">{said.ask}</Popover.Title>
              <p data-slot="selection-ask-quote">{said.quote(selected?.text ?? '')}</p>
              <form
                data-slot="selection-ask-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (selected && question.trim() !== '') {
                    onAsk(selected.text, question.trim());
                    close();
                  }
                }}
              >
                <label data-slot="selection-ask-label">
                  <span>{said.label}</span>
                  <input
                    data-slot="selection-ask-input"
                    value={question}
                    placeholder={said.placeholder}
                    onChange={(event) => setQuestion(event.target.value)}
                  />
                </label>
                <OrielButton
                  slot="selection-ask-send"
                  look="primary"
                  type="submit"
                  reason={question.trim() === '' ? said.empty : undefined}
                >
                  {said.send}
                </OrielButton>
              </form>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
