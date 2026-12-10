import { formatElapsed } from '../../core/index.ts';
import { CheckMark } from '../../primitives/icons.tsx';
import { useWords } from '../../primitives/words.tsx';

export type ChecklistState = 'done' | 'now' | 'next';

export interface ChecklistItem {
  id: string;
  label: string;
  state: ChecklistState;
  took?: number;
}

export interface ChecklistWords {
  label: string;
  states: Record<ChecklistState, string>;
  count: (done: number, of: number) => string;
  now: string;
  took: (ms: number) => string;
}

export const CHECKLIST_WORDS: ChecklistWords = {
  label: 'Checklist',
  states: { done: ', done', now: ', under way', next: ', next' },
  count: (done, of) => (done === of ? 'All done' : `${done} of ${of} done`),
  now: 'Now',
  took: formatElapsed,
};

export interface ChecklistProps {
  items: ChecklistItem[];
  numbered?: boolean;
  counted?: boolean;
  timed?: boolean;
  words?: Partial<ChecklistWords>;
}

function Mark({ item, number, numbered }: { item: ChecklistItem; number: number; numbered: boolean }) {
  if (item.state === 'done') return <CheckMark />;
  return numbered ? <>{number}</> : null;
}

export function Checklist({
  items,
  numbered = false,
  counted = false,
  timed = false,
  words,
}: ChecklistProps) {
  const said = useWords('Checklist', CHECKLIST_WORDS, words);
  const done = items.filter((item) => item.state === 'done').length;
  return (
    <div data-slot="checklist" data-numbered={numbered || undefined}>
      {counted && items.length > 0 && (
        <p data-slot="checklist-count" role="status">
          {said.count(done, items.length)}
        </p>
      )}
      <ol data-slot="checklist-items" aria-label={said.label}>
        {items.map((item, at) => (
          <li
            key={item.id}
            data-slot="checklist-item"
            data-state={item.state}
            aria-current={item.state === 'now' ? 'step' : undefined}
          >
            <span data-slot="checklist-mark" aria-hidden="true">
              <Mark item={item} number={at + 1} numbered={numbered} />
            </span>
            <span data-slot="checklist-label">
              {item.label}
              <span data-oriel-hidden="">{said.states[item.state]}</span>
            </span>
            {timed && (
              <span data-slot="checklist-time">
                {item.state === 'now'
                  ? said.now
                  : item.state === 'done' && item.took !== undefined
                    ? said.took(item.took)
                    : ''}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
