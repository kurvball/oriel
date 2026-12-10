import type { Element } from 'hast';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import { Children, memo, useMemo, type ReactNode } from 'react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { isAway, safeHref, useHost, type DrawLink } from '../../primitives/host.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { CodeBlock } from '../code-block/index.ts';
import { blocksOf, codeOf, treeOf, type AlertTone, type Piece, type Profile, type Target } from './parse.ts';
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
  drawLink?: DrawLink;
  words?: Partial<MarkdownWords>;
}

type Anchor = { href?: string; title?: string; children?: ReactNode };

const described = (title: string | undefined): title is string => (title ?? '').trim() !== '';

const worded = (children: ReactNode) => Children.toArray(children).some((child) => child !== '');
type Image = { src?: string; alt?: string };
type Box = { checked?: boolean; type?: string };

function useParts(
  profile: Profile,
  said: MarkdownWords,
  given: DrawLink | undefined,
): { settled: Partial<Components>; open: Partial<Components> } {
  const host = useHost();
  const drawLink = given ?? host.drawLink;
  return useMemo(() => {
    const screened = new Map<string, string | null>();
    const safeOf = (href: string) => {
      if (!screened.has(href)) screened.set(href, safeHref(href));
      return screened.get(href)!;
    };
    const blocked = ({ alt }: Image) => (
      <span data-slot="markdown-image-blocked">{said.imageBlocked(alt ?? '')}</span>
    );
    const hooked = ({ href, title, children }: Anchor) => drawLink?.({ href: href ?? '', title, children });
    const text = ({ title, children }: Anchor) =>
      described(title) && worded(children) ? (
        <OrielTip content={title} look="note">
          <button type="button" data-slot="markdown-term">
            {children}
          </button>
        </OrielTip>
      ) : (
        <span data-slot="markdown-link-text">{children}</span>
      );
    if (profile === 'safe') {
      const a = (anchor: Anchor) => {
        const custom = hooked(anchor);
        return custom === undefined ? text(anchor) : custom;
      };
      const safe = { a, img: blocked };
      return { settled: safe, open: safe };
    }
    const settled: Partial<Components> = {
      a: (anchor: Anchor) => {
        const custom = hooked(anchor);
        if (custom !== undefined) return custom;
        const { href, title, children } = anchor;
        const safe = safeOf(href ?? '');
        if (!safe || (described(title) && safe === '#')) return text(anchor);
        const away = isAway(safe);
        const open = host.openLink;
        const drawn = (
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
        return described(title) ? (
          <OrielTip content={title} look="note">
            {drawn}
          </OrielTip>
        ) : (
          drawn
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
  }, [profile, said, host, drawLink]);
}

interface BlockProps {
  pieces: readonly Piece[];
  definitions: ReadonlyMap<string, Target>;
  profile: Profile;
  alerts: Record<AlertTone, string>;
  parts: Partial<Components>;
}

const samePieces = (before: readonly Piece[], after: readonly Piece[]): boolean =>
  before.length === after.length &&
  before.every(
    (piece, at) =>
      piece.source === after[at]!.source &&
      piece.path === after[at]!.path &&
      piece.spread === after[at]!.spread,
  );

const Block = memo(
  function Block({ pieces, definitions, profile, alerts, parts }: BlockProps) {
    return toJsxRuntime(treeOf(pieces, profile, alerts, definitions), {
      Fragment,
      jsx,
      jsxs,
      components: parts,
      passNode: true,
      tableCellAlignToStyle: false,
    });
  },
  (before, after) =>
    samePieces(before.pieces, after.pieces) &&
    before.profile === after.profile &&
    before.parts === after.parts &&
    before.alerts === after.alerts,
);

export function Markdown({ text, profile = 'safe', streaming = false, drawLink, words }: MarkdownProps) {
  const said = useWords('Markdown', MARKDOWN_WORDS, words);
  const parts = useParts(profile, said, drawLink);
  const { groups, definitions } = useMemo(() => blocksOf(text), [text]);
  return (
    <div data-slot="markdown" data-profile={profile} data-streaming={streaming || undefined}>
      {groups.map((pieces, at) => (
        <Block
          key={at}
          pieces={pieces}
          definitions={definitions}
          profile={profile}
          alerts={said.alerts}
          parts={streaming && at === groups.length - 1 ? parts.open : parts.settled}
        />
      ))}
    </div>
  );
}
