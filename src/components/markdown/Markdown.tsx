import type { Element } from 'hast';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import { memo, useMemo, type ReactNode } from 'react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { isAway, safeHref, useHost } from '../../primitives/host.tsx';
import { CodeBlock } from '../code-block/index.ts';
import { blocksOf, codeOf, treeOf, type AlertTone, type Profile } from './parse.ts';
import { useWords } from '../../primitives/words.tsx';

export interface MarkdownWords {
  imageBlocked: (alt: string) => string;
  alerts: Record<AlertTone, string>;
  taskDone: string;
  taskOpen: string;
}

export const MARKDOWN_WORDS: MarkdownWords = {
  imageBlocked: (alt) => (alt ? `Image not loaded: ${alt}` : 'Image not loaded'),
  alerts: { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution' },
  taskDone: 'Done',
  taskOpen: 'Not done',
};

export interface MarkdownProps {
  text: string;
  profile?: Profile;
  streaming?: boolean;
  words?: Partial<MarkdownWords>;
}

type Anchor = { href?: string; children?: ReactNode };
type Image = { src?: string; alt?: string };
type Box = { checked?: boolean; type?: string };

function useParts(
  profile: Profile,
  said: MarkdownWords,
): { settled: Partial<Components>; open: Partial<Components> } {
  const host = useHost();
  return useMemo(() => {
    const blocked = ({ alt }: Image) => (
      <span data-slot="markdown-image-blocked">{said.imageBlocked(alt ?? '')}</span>
    );
    const text = ({ children }: Anchor) => <span data-slot="markdown-link-text">{children}</span>;
    if (profile === 'safe') {
      const safe = { a: text, img: blocked };
      return { settled: safe, open: safe };
    }
    const settled: Partial<Components> = {
      a: ({ href, children }: Anchor) => {
        const safe = safeHref(href ?? '');
        if (!safe) return text({ children });
        const away = isAway(safe);
        const open = host.openLink;
        return (
          <a
            data-slot="markdown-link"
            href={safe}
            {...(away && { target: '_blank', rel: 'noopener noreferrer' })}
            onClick={
              open
                ? (event) => {
                    event.preventDefault();
                    open(safe);
                  }
                : undefined
            }
          >
            {children}
          </a>
        );
      },
      img: ({ src, alt }: Image) =>
        src && host.allowImage(src) ? (
          <img data-slot="markdown-image" src={src} alt={alt ?? ''} loading="lazy" />
        ) : (
          blocked({ alt })
        ),
      input: ({ checked, type }: Box) =>
        type === 'checkbox' ? (
          <span
            data-slot="markdown-task"
            data-done={checked || undefined}
            role="img"
            aria-label={checked ? said.taskDone : said.taskOpen}
          />
        ) : null,
      pre: ({ node }: { node?: Element }) => {
        const { code, language } = node ? codeOf(node) : { code: '', language: undefined };
        return <CodeBlock code={code} language={language} />;
      },
    };
    const open: Partial<Components> = {
      ...settled,
      pre: ({ node }: { node?: Element }) => {
        const { code, language } = node ? codeOf(node) : { code: '', language: undefined };
        return <CodeBlock code={code} language={language} plain />;
      },
    };
    return { settled, open };
  }, [profile, said, host]);
}

interface BlockProps {
  source: string;
  profile: Profile;
  alerts: Record<AlertTone, string>;
  parts: Partial<Components>;
}

const Block = memo(
  function Block({ source, profile, alerts, parts }: BlockProps) {
    return toJsxRuntime(treeOf(source, profile, alerts), {
      Fragment,
      jsx,
      jsxs,
      components: parts,
      passNode: true,
      tableCellAlignToStyle: false,
    });
  },
  (before, after) =>
    before.source === after.source &&
    before.profile === after.profile &&
    before.parts === after.parts &&
    before.alerts === after.alerts,
);

export function Markdown({ text, profile = 'safe', streaming = false, words }: MarkdownProps) {
  const said = useWords('Markdown', MARKDOWN_WORDS, words);
  const parts = useParts(profile, said);
  const { blocks, definitions } = useMemo(() => blocksOf(text), [text]);
  return (
    <div data-slot="markdown" data-profile={profile} data-streaming={streaming || undefined}>
      {blocks.map((source, at) => (
        <Block
          key={at}
          source={definitions ? `${source}\n\n${definitions}` : source}
          profile={profile}
          alerts={said.alerts}
          parts={streaming && at === blocks.length - 1 ? parts.open : parts.settled}
        />
      ))}
    </div>
  );
}
