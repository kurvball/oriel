import type { ReactNode } from 'react';
import type { Attention } from '../../core/index.ts';
import { useWords } from '../../primitives/words.tsx';
import { ATTENTION_MARK_WORDS, AttentionMark } from '../attention-mark/index.ts';

export interface WorkLinkFact {
  name: string;
  value: ReactNode;
}

export interface WorkLinkCardProps {
  title: string;
  attention?: Attention;
  state?: string;
  line?: string;
  reason?: string;
  next?: string;
  kind?: string;
  place?: string;
  icon?: ReactNode;
  tag?: string;
  about?: string;
  facts?: WorkLinkFact[];
}

export function WorkLinkCard({
  title,
  attention = 'none',
  state,
  line,
  reason,
  next,
  kind,
  place,
  icon,
  tag,
  about,
  facts = [],
}: WorkLinkCardProps) {
  const said = useWords('AttentionMark', ATTENTION_MARK_WORDS);
  const stands = [attention === 'none' ? '' : said.attention[attention], state ?? '']
    .filter(Boolean)
    .join(' · ');
  const kicker = [kind, place].filter(Boolean).join(' · ');
  const banded = stands !== '' || line !== undefined || reason !== undefined || next !== undefined;
  return (
    <span data-slot="work-link-card" data-attention={attention}>
      {banded && (
        <span data-slot="work-link-card-state">
          {stands && (
            <span data-slot="work-link-card-stands">
              <AttentionMark attention={attention} />
              {stands}
            </span>
          )}
          {line && (
            <span data-slot="work-link-card-line" data-line={attention === 'needs' ? 'ask' : 'news'}>
              {line}
            </span>
          )}
          {reason && reason !== line && <span data-slot="work-link-card-reason">{reason}</span>}
          {next && <span data-slot="work-link-card-next">{next}</span>}
        </span>
      )}
      {(kicker || tag) && (
        <span data-slot="work-link-card-kicker">
          {icon && (
            <span data-slot="work-link-card-icon" aria-hidden="true">
              {icon}
            </span>
          )}
          {kicker}
          {tag && <span data-slot="work-link-card-tag">{tag}</span>}
        </span>
      )}
      <span data-slot="work-link-card-title">{title}</span>
      {about && <span data-slot="work-link-card-about">{about}</span>}
      {facts.length > 0 && (
        <span data-slot="work-link-card-facts">
          {facts.map((fact, at) => (
            <span key={at} data-slot="work-link-card-fact">
              <span data-slot="work-link-card-fact-name">{fact.name}</span>
              <span data-slot="work-link-card-fact-value">{fact.value}</span>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
