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
  quote: (text: string) => string;
}

export const SELECTION_ASK_WORDS: SelectionAskWords = {
  ask: 'Ask about this',
  label: 'Your question about the selected words',
  placeholder: 'What do you want to know?',
  send: 'Ask',
  quote: (text) => `“${text.length > 120 ? `${text.slice(0, 119)}…` : text}”`,
};

export interface SelectionAskProps {
  children: ReactNode;
  selection?: Selected | null;
  onAsk: (text: string, question: string) => void;
  words?: Partial<SelectionAskWords>;
}

export function SelectionAsk({ children, selection, onAsk, words }: SelectionAskProps) {
  const said = useWords('SelectionAsk', SELECTION_ASK_WORDS, words);
  const host = useHost();
  const area = useRef<HTMLDivElement>(null);
  const found = useSelection(area);
  const selected = selection === undefined ? found.selected : selection;
  const [question, setQuestion] = useState('');
  const anchor = useMemo(() => {
    if (!selected) return null;
    const { top, left, width, height } = selected.rect;
    return { getBoundingClientRect: () => DOMRect.fromRect({ x: left, y: top, width, height }) };
  }, [selected]);
  return (
    <div data-slot="selection-ask" ref={area}>
      {children}
      <Popover.Root
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) found.clear();
        }}
      >
        <Popover.Portal container={host.portal ?? undefined}>
          <Popover.Positioner anchor={anchor} side="top" sideOffset={8}>
            <Popover.Popup data-slot="selection-ask-popup" initialFocus={false}>
              <Popover.Title data-slot="selection-ask-title">{said.ask}</Popover.Title>
              <p data-slot="selection-ask-quote">{said.quote(selected?.text ?? '')}</p>
              <form
                data-slot="selection-ask-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (selected && question.trim() !== '') {
                    onAsk(selected.text, question.trim());
                    setQuestion('');
                    found.clear();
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
                <OrielButton slot="selection-ask-send" look="primary" type="submit">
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
