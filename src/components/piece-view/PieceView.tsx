import { useId, type ReactNode } from 'react';
import { MarkedLines } from '../../primitives/lines.tsx';
import { useWords } from '../../primitives/words.tsx';
import type { TryMode } from '../try-frame/index.ts';
import { TryFailures, type TryBroke, type TryFailure } from '../try-failures/index.ts';

type Side = Exclude<TryMode, 'diff'>;

export interface PieceScheme {
  tree: string | null;
  threw: string | null;
  errors: string[];
  violations: { id: string; help: string }[];
  screenshot?: string | null;
}

export interface PieceViewWords {
  on: Record<Side, string>;
  scheme: (scheme: string) => string;
  tree: string;
  threw: (message: string) => string;
  violations: string;
  errors: string;
  screenshot: (scheme: string) => string;
  notRun: string;
  only: Record<Side, string>;
}

export const PIECE_VIEW_WORDS: PieceViewWords = {
  on: { base: 'On the base', head: 'On the head' },
  scheme: (scheme) => `The ${scheme} scheme`,
  tree: 'Its accessibility tree',
  threw: (message) => `It threw: ${message}`,
  violations: 'Accessibility problems',
  errors: 'Errors in the console',
  screenshot: (scheme) => `The component in the ${scheme} scheme`,
  notRun: 'Not run yet.',
  only: { base: 'Only on the base: ', head: 'Only on the head: ' },
};

export interface PieceViewProps {
  side: Side;
  title?: string;
  schemes?: Record<string, PieceScheme> | null;
  against?: Record<string, PieceScheme> | null;
  failures?: TryFailure[];
  broke?: TryBroke | null;
  children?: ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<PieceViewWords>;
}

export function PieceView({
  side,
  title,
  schemes,
  against,
  failures,
  broke,
  children,
  level = 3,
  words,
}: PieceViewProps) {
  const said = useWords('PieceView', PIECE_VIEW_WORDS, words);
  const id = useId();
  const below = Math.min(level + 1, 6) as 3 | 4 | 5 | 6;
  const Heading = `h${level}` as const;
  const Part = `h${below}` as const;
  return (
    <section data-slot="piece-view" data-side={side} aria-labelledby={id}>
      <Heading id={id} data-slot="piece-view-title">
        {title ?? said.on[side]}
      </Heading>
      {children && <div data-slot="piece-view-live">{children}</div>}
      <TryFailures failures={failures} broke={broke} level={below} />
      {schemes
        ? Object.entries(schemes).map(([name, scheme]) => (
            <div key={name} data-slot="piece-view-scheme" data-scheme={name}>
              <Part data-slot="piece-view-scheme-title">{said.scheme(name)}</Part>
              {scheme.threw && <p data-slot="piece-view-threw">{said.threw(scheme.threw)}</p>}
              {!scheme.threw && scheme.tree !== null && (
                <>
                  <p data-slot="piece-view-label">{said.tree}</p>
                  <MarkedLines
                    slot="piece-view-tree"
                    text={scheme.tree}
                    against={against ? (against[name]?.tree ?? '') : null}
                    only={said.only[side]}
                  />
                </>
              )}
              {scheme.violations.length > 0 && (
                <>
                  <p data-slot="piece-view-label" id={`${id}-${name}-violations`}>
                    {said.violations}
                  </p>
                  <ul data-slot="piece-view-violations" aria-labelledby={`${id}-${name}-violations`}>
                    {scheme.violations.map((each, at) => (
                      <li key={`${each.id}:${at}`} data-slot="piece-view-violation">
                        <code data-slot="piece-view-rule">{each.id}</code> {each.help}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {scheme.errors.length > 0 && (
                <>
                  <p data-slot="piece-view-label">{said.errors}</p>
                  <pre data-slot="piece-view-errors">
                    <code>{scheme.errors.join('\n')}</code>
                  </pre>
                </>
              )}
              {scheme.screenshot && (
                <img data-slot="piece-view-screenshot" src={scheme.screenshot} alt={said.screenshot(name)} />
              )}
            </div>
          ))
        : !children && <p data-slot="piece-view-not-run">{said.notRun}</p>}
    </section>
  );
}
