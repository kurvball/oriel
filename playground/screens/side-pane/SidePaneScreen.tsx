import { Document, RunRoster, RunTree } from '@kurvball/oriel';
import { replay, type Doc, type Recording } from '@kurvball/oriel/core';
import { useState } from 'react';
import written from '../../recordings/document.json' with { type: 'json' };
import forked from '../../recordings/forked.json' with { type: 'json' };

const RUN = replay(forked as Recording);
const RECORDED = replay(written as Recording).docs[0]!;

const COMPARISON: Doc = {
  id: 'comparison',
  title: 'How the two checkouts answer a failed payment',
  kind: 'Findings',
  state: 'ready',
  sections: [
    {
      id: 'answer',
      heading: 'The answer',
      blocks: [
        {
          kind: 'text',
          text: 'The card flow retries twice, then shows the form again. The invoice flow **never retries**.',
        },
        {
          kind: 'quote',
          text: 'The invoice flow never retries: it marks the order unpaid and emails the customer.',
          source: 'Read the invoice checkout',
        },
      ],
    },
    {
      id: 'picture',
      heading: 'Side by side',
      blocks: [
        {
          kind: 'figure',
          alt: 'Basket totals before and after the fix',
          src: '/figures/basket.svg',
          caption: 'The three baskets the tests use.',
        },
      ],
    },
    {
      id: 'risk',
      heading: 'What to watch',
      blocks: [
        {
          kind: 'callout',
          tone: 'warning',
          text: 'Making invoices retry would email the customer more than once.',
        },
        {
          kind: 'files',
          files: [
            { path: 'apps/web/checkout/card/retry.ts', change: 'read' },
            { path: 'apps/web/checkout/invoice/send.ts', change: 'read' },
          ],
        },
      ],
    },
  ],
};

export function SidePaneScreen() {
  const [selected, setSelected] = useState<string | undefined>(RUN.runs[0]?.id);
  const [doc, setDoc] = useState<'findings' | 'notes'>('findings');
  return (
    <article className="page gate">
      <h1>Side pane</h1>
      <p>A forked session's runs, as a tree and a roster, beside the documents its agents wrote.</p>
      <div className="side-grid">
        <section aria-labelledby="runs-heading" className="side-runs">
          <h2 id="runs-heading">Runs</h2>
          <RunTree runs={RUN.runs} turns={RUN.turns} selected={selected} onSelect={setSelected} />
          <h2>Who worked</h2>
          <RunRoster runs={RUN.runs} selected={selected} onSelect={setSelected} />
        </section>
        <section aria-labelledby="docs-heading" className="side-docs">
          <h2 id="docs-heading" className="hidden">
            Documents
          </h2>
          <div className="tabs" role="group" aria-label="Documents">
            <button
              type="button"
              data-oriel-button={doc === 'findings' ? 'primary' : 'plain'}
              aria-pressed={doc === 'findings'}
              onClick={() => setDoc('findings')}
            >
              Findings
            </button>
            <button
              type="button"
              data-oriel-button={doc === 'notes' ? 'primary' : 'plain'}
              aria-pressed={doc === 'notes'}
              onClick={() => setDoc('notes')}
            >
              Release notes
            </button>
          </div>
          <Document doc={doc === 'findings' ? COMPARISON : RECORDED} />
        </section>
      </div>
    </article>
  );
}
