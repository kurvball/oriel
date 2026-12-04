import { useId, type ElementType, type ReactNode } from 'react';
import type { Doc, DocState } from '../../core/index.ts';
import { useHost } from '../../primitives/host.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useCopied } from '../../primitives/useCopied.ts';
import { useWords } from '../../primitives/words.tsx';
import { DocSection, textOf } from '../doc-section/index.ts';
import type { MarkdownProfile } from '../markdown/index.ts';

export interface DocumentWords {
  states: Record<DocState, string>;
  empty: string;
  copy: string;
  copied: string;
}

export const DOCUMENT_WORDS: DocumentWords = {
  states: { draft: 'Draft', writing: 'Writing', ready: 'Ready' },
  empty: 'Nothing written yet.',
  copy: 'Copy',
  copied: 'Copied',
};

export interface DocumentProps {
  doc: Doc;
  level?: 1 | 2;
  markdown?: MarkdownProfile;
  actions?: ReactNode;
  words?: Partial<DocumentWords>;
}

export const markdownOf = (doc: Doc): string =>
  [
    `# ${doc.title}`,
    ...doc.sections.map((section) =>
      [section.heading && `## ${section.heading}`, textOf(section.blocks)].filter(Boolean).join('\n\n'),
    ),
  ].join('\n\n');

export function Document({ doc, level = 2, markdown = 'full', actions, words }: DocumentProps) {
  const said = useWords('Document', DOCUMENT_WORDS, words);
  const titleId = useId();
  const host = useHost();
  const copying = useCopied(host.copy);
  const Title = `h${level}` as ElementType;
  const state = doc.state ?? 'ready';
  return (
    <article
      data-slot="document"
      data-state={state}
      aria-labelledby={titleId}
      aria-busy={state === 'writing' || undefined}
    >
      <header data-slot="document-header">
        <p data-slot="document-kind">
          {doc.kind && <span data-slot="document-kind-word">{doc.kind}</span>}{' '}
          <span data-slot="document-state">{said.states[state]}</span>
        </p>
        <Title data-slot="document-title" id={titleId}>
          {doc.title}
        </Title>
        <div data-slot="document-actions">
          <OrielButton slot="document-copy" look="quiet" onClick={() => copying.copyText(markdownOf(doc))}>
            {copying.copied ? said.copied : said.copy}
          </OrielButton>
          {actions}
        </div>
        <span data-slot="document-status" data-oriel-hidden="" role="status">
          {copying.copied ? said.copied : ''}
        </span>
      </header>
      {doc.sections.length === 0 ? (
        <p data-slot="document-empty">{said.empty}</p>
      ) : (
        doc.sections.map((section) => (
          <DocSection key={section.id} section={section} level={level === 1 ? 2 : 3} markdown={markdown} />
        ))
      )}
    </article>
  );
}
