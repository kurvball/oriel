import { useId, useState, type ElementType } from 'react';
import type { Block, Section } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';
import { Callout } from '../callout/index.ts';
import { CodeBlock } from '../code-block/index.ts';
import { FileList } from '../file-list/index.ts';
import { Figure } from '../figure/index.ts';
import { Markdown, type MarkdownProfile } from '../markdown/index.ts';
import { ProseDiff } from '../prose-diff/index.ts';
import { Quote } from '../quote/index.ts';

export interface DocSectionWords {
  writing: string;
  changed: string;
  showChange: string;
}

export const DOC_SECTION_WORDS: DocSectionWords = {
  writing: 'Writing…',
  changed: 'Changed',
  showChange: 'Show what changed',
};

export interface DocSectionProps {
  section: Section;
  level?: 2 | 3 | 4;
  markdown?: MarkdownProfile;
  showChange?: boolean;
  onShowChangeChange?: (shown: boolean) => void;
  onOpenRun?: (run: string) => void;
  words?: Partial<DocSectionWords>;
}

const textOf = (blocks: Block[]): string =>
  blocks
    .map((block) => ('text' in block ? block.text : ''))
    .filter(Boolean)
    .join('\n\n');

function BlockView({
  block,
  markdown,
  streaming,
  onOpenRun,
}: {
  block: Block;
  markdown: MarkdownProfile;
  streaming: boolean;
  onOpenRun?: (run: string) => void;
}) {
  switch (block.kind) {
    case 'text':
      return <Markdown text={block.text} profile={markdown} streaming={streaming} />;
    case 'callout':
      return (
        <Callout tone={block.tone} title={block.title}>
          <Markdown text={block.text} profile={markdown} />
        </Callout>
      );
    case 'quote':
      return (
        <Quote source={block.source} run={block.run} onOpenRun={onOpenRun}>
          {block.text}
        </Quote>
      );
    case 'figure':
      return <Figure alt={block.alt} src={block.src} caption={block.caption} />;
    case 'files':
      return <FileList files={block.files} />;
    case 'code':
      return <CodeBlock code={block.code} language={block.language} />;
    default:
      return null;
  }
}

export function DocSection({
  section,
  level = 3,
  markdown = 'full',
  showChange,
  onShowChangeChange,
  onOpenRun,
  words,
}: DocSectionProps) {
  const said = useWords('DocSection', DOC_SECTION_WORDS, words);
  const headingId = useId();
  const changeId = useId();
  const [openHere, setOpen] = useState(false);
  const open = showChange ?? openHere;
  const Heading = `h${level}` as ElementType;
  const writing = section.state === 'writing';
  const changed = section.state === 'changed' && section.before !== undefined;
  return (
    <section
      data-slot="doc-section"
      data-state={section.state ?? 'ready'}
      aria-labelledby={section.heading ? headingId : undefined}
      aria-busy={writing || undefined}
    >
      {section.heading && (
        <Heading data-slot="doc-section-heading" id={headingId}>
          {section.heading}
        </Heading>
      )}
      {(writing || section.state === 'changed') && (
        <p data-slot="doc-section-state">{writing ? said.writing : said.changed}</p>
      )}
      {section.blocks.map((block, at) => (
        <BlockView
          key={at}
          block={block}
          markdown={markdown}
          streaming={writing && at === section.blocks.length - 1}
          onOpenRun={onOpenRun}
        />
      ))}
      {changed && (
        <>
          <button
            type="button"
            data-slot="doc-section-show-change"
            aria-expanded={open}
            aria-controls={changeId}
            onClick={() => {
              setOpen(!open);
              onShowChangeChange?.(!open);
            }}
          >
            {said.showChange}
          </button>
          <div data-slot="doc-section-change" id={changeId} hidden={!open}>
            {open && <ProseDiff before={section.before!} after={textOf(section.blocks)} />}
          </div>
        </>
      )}
    </section>
  );
}
