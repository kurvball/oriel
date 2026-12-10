import { useRef, useState, type ElementType, type KeyboardEvent, type ReactNode } from 'react';
import { useWords } from '../../primitives/words.tsx';

export interface PageEntry {
  id: string;
  name: string;
  hint?: string;
  count?: number;
}

export interface PageGroup {
  label?: string;
  mono?: boolean;
  pages: PageEntry[];
}

export interface PageListSection {
  id: string;
  title: string;
}

export interface PageListWords {
  label: string;
  find: string;
  none: (query: string) => string;
  empty: string;
  count: (count: number) => string;
  sections: string;
}

export const PAGE_LIST_WORDS: PageListWords = {
  label: 'Pages',
  find: 'Find a page',
  none: (query) => `No page has “${query}” in its name.`,
  empty: 'No pages yet.',
  count: (count) => `${count} ${count === 1 ? 'file' : 'files'}`,
  sections: 'On this page',
};

export interface PageListProps {
  groups: PageGroup[];
  current?: string;
  sections?: PageListSection[];
  query?: string;
  onQueryChange?: (query: string) => void;
  onPage: (id: string) => void;
  onSection?: (id: string) => void;
  tools?: ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<PageListWords>;
}

const sectionKey = (id: string): string => `\0${id}`;

const MOVES: Record<string, (at: number, last: number) => number> = {
  ArrowDown: (at, last) => Math.min(last, at + 1),
  ArrowUp: (at) => at - 1,
  Home: () => 0,
  End: (_, last) => last,
};

export function PageList({
  groups,
  current,
  sections = [],
  query,
  onQueryChange,
  onPage,
  onSection,
  tools,
  level = 2,
  words,
}: PageListProps) {
  const said = useWords('PageList', PAGE_LIST_WORDS, words);
  const [typed, setTyped] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const Label = `h${level}` as ElementType;
  const asked = query ?? typed;
  const wanted = asked.trim().toLowerCase();
  const has = (page: PageEntry) =>
    wanted === '' || [page.name, page.hint ?? ''].some((text) => text.toLowerCase().includes(wanted));
  const found = groups
    .map((group) => ({ ...group, pages: group.pages.filter(has) }))
    .filter((group) => group.pages.length > 0);
  const shown = found.flatMap((group) => group.pages.map((page) => page.id));
  const stop = current !== undefined && shown.includes(current) ? current : shown[0];
  const under = onSection ? sections : [];
  const order = shown.flatMap((id) =>
    id === current ? [id, ...under.map((each) => sectionKey(each.id))] : [id],
  );
  const type = (next: string) => {
    setTyped(next);
    onQueryChange?.(next);
  };
  const move = (event: KeyboardEvent<HTMLButtonElement>, from: string) => {
    const step = MOVES[event.key];
    if (!step) return;
    event.preventDefault();
    const to = step(order.indexOf(from), order.length - 1);
    if (to < 0) field.current?.focus();
    else rows.current.get(order[to]!)?.focus();
  };
  const keep = (key: string) => (element: HTMLButtonElement | null) => {
    if (element) rows.current.set(key, element);
    else rows.current.delete(key);
  };
  return (
    <nav data-slot="page-list" aria-label={said.label}>
      {tools && <div data-slot="page-list-tools">{tools}</div>}
      <label data-slot="page-list-find">
        <span data-oriel-hidden="">{said.find}</span>
        <input
          ref={field}
          type="search"
          data-slot="page-list-field"
          placeholder={said.find}
          value={asked}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            const first = shown[0];
            if (event.key === 'Enter' && first !== undefined) onPage(first);
            else if (event.key === 'ArrowDown' && stop !== undefined) {
              event.preventDefault();
              rows.current.get(stop)?.focus();
            } else if (event.key === 'Escape' && asked !== '') {
              event.stopPropagation();
              type('');
            }
          }}
        />
      </label>
      <div data-slot="page-list-groups">
        {found.map((group, at) => (
          <div key={at} data-slot="page-list-group" data-mono={group.mono || undefined}>
            {group.label && <Label data-slot="page-list-group-label">{group.label}</Label>}
            <ul data-slot="page-list-pages">
              {group.pages.map((page) => (
                <li key={page.id} data-slot="page-list-page">
                  <button
                    ref={keep(page.id)}
                    type="button"
                    data-slot="page-list-open"
                    aria-current={page.id === current ? 'page' : undefined}
                    tabIndex={page.id === stop ? 0 : -1}
                    title={page.hint}
                    onClick={() => onPage(page.id)}
                    onKeyDown={(event) => move(event, page.id)}
                  >
                    <span data-slot="page-list-name">{page.name}</span>
                    {page.count !== undefined && ' '}
                    {page.count !== undefined && (
                      <span data-slot="page-list-count">
                        <span aria-hidden="true">{page.count}</span>
                        <span data-oriel-hidden="">{said.count(page.count)}</span>
                      </span>
                    )}
                  </button>
                  {page.id === current && under.length > 0 && (
                    <ul data-slot="page-list-sections" aria-label={said.sections}>
                      {under.map((section) => (
                        <li key={section.id}>
                          <button
                            ref={keep(sectionKey(section.id))}
                            type="button"
                            data-slot="page-list-section"
                            tabIndex={-1}
                            onClick={() => onSection?.(section.id)}
                            onKeyDown={(event) => move(event, sectionKey(section.id))}
                          >
                            {section.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {shown.length === 0 && (
          <p data-slot="page-list-none" role="status">
            {wanted === '' ? said.empty : said.none(asked.trim())}
          </p>
        )}
      </div>
    </nav>
  );
}
