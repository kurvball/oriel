import { useId } from 'react';
import { useWords } from '../../primitives/words.tsx';

export interface TryFailure {
  line?: number | null;
  step?: number | null;
  text: string;
  expected?: string | null;
  got?: string | null;
}

export interface TryBroke {
  step: string;
  says: string;
}

export interface TryFailuresWords {
  label: string;
  line: (line: number) => string;
  step: (step: number) => string;
  expected: (expected: string | null, got: string | null) => string;
  broke: (broke: TryBroke) => string;
}

export const TRY_FAILURES_WORDS: TryFailuresWords = {
  label: 'Fails',
  line: (line) => `Line ${line}`,
  step: (step) => `Step ${step}`,
  expected: (expected, got) => `Expected ${expected ?? 'nothing'}, got ${got ?? 'nothing'}.`,
  broke: ({ step, says }) => `It didn’t run (${step}): ${says}`,
};

export interface TryFailuresProps {
  failures?: TryFailure[];
  broke?: TryBroke | null;
  level?: 2 | 3 | 4 | 5 | 6;
  words?: Partial<TryFailuresWords>;
}

export function TryFailures({ failures = [], broke, level = 3, words }: TryFailuresProps) {
  const said = useWords('TryFailures', TRY_FAILURES_WORDS, words);
  const id = useId();
  if (!broke && failures.length === 0) return null;
  const Heading = `h${level}` as const;
  return (
    <div data-slot="try-failures">
      {broke && <p data-slot="try-failures-broke">{said.broke(broke)}</p>}
      {failures.length > 0 && (
        <>
          <Heading id={id} data-slot="try-failures-label">
            {said.label}
          </Heading>
          <ul data-slot="try-failures-list" aria-labelledby={id}>
            {failures.map((each, at) => {
              const where =
                each.line != null ? said.line(each.line) : each.step != null ? said.step(each.step) : null;
              const told = each.expected != null || each.got != null;
              return (
                <li key={at} data-slot="try-failure">
                  {where && <span data-slot="try-failure-where">{where}</span>}
                  {where && ' '}
                  <span data-slot="try-failure-text">{each.text}</span>
                  {told && ' '}
                  {told && (
                    <span data-slot="try-failure-expected">
                      {said.expected(each.expected ?? null, each.got ?? null)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
