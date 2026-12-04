import type { Highlighted } from '../../primitives/host.tsx';
import { useHost } from '../../primitives/host.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useCopied } from '../../primitives/useCopied.ts';
import { useHighlighted } from '../../primitives/useHighlighted.ts';
import { useWords } from '../../primitives/words.tsx';
import { HIDDEN } from '../../primitives/hidden.ts';

export interface CodeBlockWords {
  copy: string;
  copied: string;
  label: (language: string | undefined) => string;
}

export const CODE_BLOCK_WORDS: CodeBlockWords = {
  copy: 'Copy',
  copied: 'Copied',
  label: (language) => (language ? `${language} code` : 'Code'),
};

export interface CodeBlockProps {
  code: string;
  language?: string;
  highlighted?: Highlighted;
  copied?: boolean;
  wrap?: boolean;
  plain?: boolean;
  onCopy?: (code: string) => void;
  words?: Partial<CodeBlockWords>;
}

function Lines({ code, highlighted }: { code: string; highlighted: Highlighted | null }) {
  if (!highlighted) return <>{code}</>;
  return (
    <>
      {highlighted.lines.map((line, row) => (
        <span key={row} data-slot="code-block-line">
          {line.map((part, at) =>
            part.token ? (
              <span key={at} className={`oriel-code-${part.token}`}>
                {part.text}
              </span>
            ) : (
              part.text
            ),
          )}
          {row < highlighted.lines.length - 1 ? '\n' : ''}
        </span>
      ))}
    </>
  );
}

export function CodeBlock({
  code,
  language,
  highlighted,
  copied,
  wrap = false,
  plain = false,
  onCopy,
  words,
}: CodeBlockProps) {
  const said = useWords('CodeBlock', CODE_BLOCK_WORDS, words);
  const host = useHost();
  const copying = useCopied(host.copy);
  const shown = useHighlighted(code, plain ? undefined : language, highlighted);
  const isCopied = copied ?? copying.copied;
  return (
    <figure data-slot="code-block" data-language={language} data-wrap={wrap || undefined}>
      <figcaption data-slot="code-block-bar">
        <span data-slot="code-block-language">{language}</span>
        <OrielButton
          slot="code-block-copy"
          look="quiet"
          data-state={isCopied ? 'copied' : 'idle'}
          onClick={() => {
            copying.copyText(code);
            onCopy?.(code);
          }}
        >
          {isCopied ? said.copied : said.copy}
        </OrielButton>
      </figcaption>
      <span data-slot="code-block-status" style={HIDDEN} role="status">
        {isCopied ? said.copied : ''}
      </span>
      <pre data-slot="code-block-pre" tabIndex={0} role="region" aria-label={said.label(language)}>
        <code>
          <Lines code={code} highlighted={shown} />
        </code>
      </pre>
    </figure>
  );
}
