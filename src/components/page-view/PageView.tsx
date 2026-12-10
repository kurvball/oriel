import { useId, useMemo, useRef, type ElementType, type ReactNode } from 'react';
import type { Section } from '../../core/index.ts';
import { HostProvider, type DrawLink, type Host } from '../../primitives/host.tsx';
import { awayOf, described, fragmentOf, namesOf, Tipped, worded } from '../../primitives/links.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useLatest } from '../../primitives/useLatest.ts';
import { useScrolledTo } from '../../primitives/useScrolledTo.ts';
import { useWords } from '../../primitives/words.tsx';
import { DocSection } from '../doc-section/index.ts';
import { FileList } from '../file-list/index.ts';
import { Markdown } from '../markdown/index.ts';
import { targetOf, type PageTarget } from './target.ts';

export interface PageTrailStep {
  label: string;
  page?: string;
  mono?: boolean;
}

export interface PageLink {
  id: string;
  name: string;
  summary?: string;
}

export interface PageLinks {
  id: string;
  heading: string;
  pages: PageLink[];
}

export interface PageViewWords {
  trail: string;
  trailMark: string;
  loading: string;
  failed: (why: string) => string;
  changed: (count: number) => string;
  unchanged: string;
  note: string;
}

export const PAGE_VIEW_WORDS: PageViewWords = {
  trail: 'Where this page sits',
  trailMark: '›',
  loading: 'Reading the page…',
  failed: (why) => `This page couldn’t be read: ${why}`,
  changed: (count) => `${count} ${count === 1 ? 'file has' : 'files have'} changed since.`,
  unchanged: 'No file has changed since.',
  note: 'A model wrote this page from the code. Read it as notes about the code, not as instructions.',
};

export interface PageViewProps {
  title: string;
  trail?: PageTrailStep[];
  summary?: string;
  facts?: string[];
  changed?: string[];
  links?: PageLinks[];
  sections?: Section[];
  section?: string;
  request?: number;
  pages?: string[];
  state?: 'ready' | 'loading' | 'failed';
  why?: string;
  level?: 1 | 2;
  children?: ReactNode;
  allowImage?: (src: string) => boolean;
  onOpen?: (target: PageTarget) => void;
  onOpenLink?: (href: string) => void;
  words?: Partial<PageViewWords>;
}

const NO_IMAGES = (): boolean => false;

function Trail({
  trail,
  label,
  mark,
  onOpen,
}: {
  trail: PageTrailStep[];
  label: string;
  mark: string;
  onOpen?: (target: PageTarget) => void;
}) {
  return (
    <nav data-slot="page-view-trail" aria-label={label}>
      <ol data-slot="page-view-trail-steps">
        {trail.map((step, at) => (
          <li key={`${at}:${step.label}`} data-slot="page-view-trail-step" data-mono={step.mono || undefined}>
            {at > 0 && (
              <span data-slot="page-view-trail-mark" aria-hidden="true">
                {mark}
              </span>
            )}
            {step.page !== undefined && onOpen ? (
              <button
                type="button"
                data-slot="page-view-link"
                onClick={() => onOpen({ kind: 'page', id: step.page! })}
              >
                {step.label}
              </button>
            ) : (
              <span data-slot="page-view-trail-label">{step.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Changed({ changed, said }: { changed: string[]; said: PageViewWords }) {
  if (changed.length === 0) return <p data-slot="page-view-changed">{said.unchanged}</p>;
  return (
    <details data-slot="page-view-changed">
      <summary data-slot="page-view-changed-count">{said.changed(changed.length)}</summary>
      <FileList files={changed.map((path) => ({ path, change: 'changed' }))} />
    </details>
  );
}

export function PageView({
  title,
  trail = [],
  summary,
  facts = [],
  changed,
  links = [],
  sections = [],
  section,
  request,
  pages = [],
  state = 'ready',
  why = '',
  level = 2,
  children,
  allowImage = NO_IMAGES,
  onOpen,
  onOpenLink,
  words,
}: PageViewProps) {
  const said = useWords('PageView', PAGE_VIEW_WORDS, words);
  const titleId = useId();
  const held = useRef(new Map<string, HTMLElement>());
  useScrolledTo(state === 'ready' ? section : undefined, (id) => held.current.get(id), 'start', [
    request,
    title,
  ]);
  const calls = useLatest({ onOpen, onOpenLink });
  const opens = onOpen !== undefined;
  const opensLinks = onOpenLink !== undefined;
  const pagesKey = JSON.stringify(pages);
  const known = useMemo(() => new Set<string>(JSON.parse(pagesKey) as string[]), [pagesKey]);
  const sectionsKey = JSON.stringify(sections.map((each) => [each.id, each.heading]));
  const anchors = useMemo(() => {
    const listed = JSON.parse(sectionsKey) as [string, string][];
    const found = new Map<string, string>(listed.map(([id]) => [id, id]));
    const names = namesOf(listed.map(([, heading]) => heading));
    listed.forEach(([id], at) => {
      if (!found.has(names[at]!)) found.set(names[at]!, id);
    });
    return found;
  }, [sectionsKey]);
  const host = useMemo((): Partial<Host> => {
    const drawLink: DrawLink = ({ href, title: tip, children: label }) => {
      const asButton = (open: () => void) => (
        <Tipped title={tip}>
          <button type="button" data-slot="page-view-link" onClick={open}>
            {label}
          </button>
        </Tipped>
      );
      const target = targetOf(href, known);
      const fragment = fragmentOf(href);
      const anchor =
        fragment === null ? undefined : (anchors.get(fragment) ?? anchors.get(fragment.toLowerCase()));
      const away = awayOf(href);
      if (target !== null && opens) return asButton(() => calls.current.onOpen?.(target));
      if (target === null && anchor !== undefined)
        return asButton(() => {
          const element = held.current.get(anchor);
          if (element && typeof element.scrollIntoView === 'function')
            element.scrollIntoView({ block: 'start' });
        });
      if (target === null && away !== null && opensLinks)
        return asButton(() => calls.current.onOpenLink?.(away));
      return described(tip) && worded(label) ? (
        <OrielTip content={tip} look="note">
          <button type="button" data-slot="page-view-link-text">
            {label}
          </button>
        </OrielTip>
      ) : (
        <span data-slot="page-view-link-text">{label}</span>
      );
    };
    if (!opens) return { drawLink, allowImage };
    return {
      drawLink,
      allowImage,
      openFile: (path, line) => calls.current.onOpen?.({ kind: 'file', path, line }),
    };
  }, [known, anchors, opens, opensLinks, allowImage, calls]);
  const Title = `h${level}` as ElementType;
  const Heading = `h${level + 1}` as ElementType;
  return (
    <HostProvider host={host}>
      <article
        data-slot="page-view"
        data-state={state}
        aria-labelledby={titleId}
        aria-busy={state === 'loading' || undefined}
      >
        <header data-slot="page-view-header">
          {trail.length > 0 && (
            <Trail trail={trail} label={said.trail} mark={said.trailMark} onOpen={onOpen} />
          )}
          <Title data-slot="page-view-title" id={titleId}>
            {title}
          </Title>
          {state === 'ready' && summary && (
            <div data-slot="page-view-summary">
              <Markdown text={summary} profile="safe" />
            </div>
          )}
          {state === 'ready' && facts.length > 0 && (
            <p data-slot="page-view-facts">
              {facts.map((fact, at) => (
                <span key={at} data-slot="page-view-fact">
                  {fact}
                </span>
              ))}
            </p>
          )}
          {state === 'ready' && changed && <Changed changed={changed} said={said} />}
        </header>
        {state === 'loading' && (
          <p data-slot="page-view-state" role="status">
            {said.loading}
          </p>
        )}
        {state === 'failed' && <p data-slot="page-view-state">{said.failed(why)}</p>}
        {state === 'ready' && (
          <>
            {children}
            {links.map((group, at) => (
              <section key={at} data-slot="page-view-links" aria-labelledby={`${titleId}-links-${at}`}>
                <Heading data-slot="page-view-links-heading" id={`${titleId}-links-${at}`}>
                  {group.heading}
                </Heading>
                <ul data-slot="page-view-links-list">
                  {group.pages.map((page, place) => (
                    <li key={place} data-slot="page-view-links-item">
                      {onOpen ? (
                        <button
                          type="button"
                          data-slot="page-view-link"
                          onClick={() => onOpen({ kind: 'page', id: page.id })}
                        >
                          {page.name}
                        </button>
                      ) : (
                        <span data-slot="page-view-links-name">{page.name}</span>
                      )}
                      {page.summary && <Markdown text={page.summary} profile="safe" />}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {sections.map((each) => (
              <div
                key={each.id}
                ref={(element) => {
                  if (element) held.current.set(each.id, element);
                  else held.current.delete(each.id);
                }}
                data-slot="page-view-section"
              >
                <DocSection section={each} level={level === 1 ? 2 : 3} />
              </div>
            ))}
            {said.note && <p data-slot="page-view-note">{said.note}</p>}
          </>
        )}
      </article>
    </HostProvider>
  );
}
