import { useId, type ReactNode } from 'react';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useWords } from '../../primitives/words.tsx';
import { useMountedText } from '../../primitives/useMountedText.ts';
import { HIDDEN } from '../../primitives/hidden.ts';

export const FAILURE_KINDS = ['transient', 'deterministic', 'stopped', 'limit'] as const;
export type FailureKind = (typeof FAILURE_KINDS)[number];

export interface FailureWords {
  titles: Record<FailureKind, string>;
  retryHelps: string;
  retryWontHelp: string;
  retry: string;
}

export const FAILURE_WORDS: FailureWords = {
  titles: {
    transient: "It didn't finish",
    deterministic: "It can't finish as it is",
    stopped: 'You stopped it',
    limit: 'It reached a limit',
  },
  retryHelps: 'Trying again may work.',
  retryWontHelp: "Trying again won't help until something changes.",
  retry: 'Try again',
};

const HELPS: Record<FailureKind, boolean> = {
  transient: true,
  deterministic: false,
  stopped: true,
  limit: false,
};

export interface FailureProps {
  kind: FailureKind;
  reason: string;
  title?: string;
  onRetry?: () => void;
  actions?: ReactNode;
  words?: Partial<FailureWords>;
}

export function Failure({ kind, reason, title, onRetry, actions, words }: FailureProps) {
  const said = useWords('Failure', FAILURE_WORDS, words);
  const titleId = useId();
  const helps = HELPS[kind];
  const announced = useMountedText(`${title ?? said.titles[kind]}. ${reason}`);
  return (
    <section data-slot="failure" data-kind={kind} aria-labelledby={titleId}>
      <span data-slot="failure-mark" aria-hidden="true" />
      <p data-slot="failure-title" id={titleId}>
        {title ?? said.titles[kind]}
      </p>
      <p data-slot="failure-reason">{reason}</p>
      <p data-slot="failure-retry-note" data-helps={helps}>
        {helps ? said.retryHelps : said.retryWontHelp}
      </p>
      <p data-slot="failure-status" style={HIDDEN} role="status">
        {announced}
      </p>
      {((onRetry && helps) || actions) && (
        <div data-slot="failure-actions">
          {onRetry && helps && (
            <OrielButton slot="failure-retry" look="primary" onClick={onRetry}>
              {said.retry}
            </OrielButton>
          )}
          {actions}
        </div>
      )}
    </section>
  );
}
