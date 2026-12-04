import { replay, span, formatElapsed, type Recording } from '@kurvball/oriel/core';
import { useState } from 'react';
import { Choice } from '../../Choice.tsx';
import asks from '../../recordings/asks.json' with { type: 'json' };
import document from '../../recordings/document.json' with { type: 'json' };
import forked from '../../recordings/forked.json' with { type: 'json' };
import plain from '../../recordings/plain.json' with { type: 'json' };
import trouble from '../../recordings/trouble.json' with { type: 'json' };

export const RECORDINGS: { slug: string; recording: Recording }[] = [
  { slug: 'plain', recording: plain as Recording },
  { slug: 'trouble', recording: trouble as Recording },
  { slug: 'forked', recording: forked as Recording },
  { slug: 'asks', recording: asks as Recording },
  { slug: 'document', recording: document as Recording },
];

export function RecordingsScreen() {
  const [slug, setSlug] = useState(RECORDINGS[0]?.slug ?? '');
  const chosen = RECORDINGS.find((each) => each.slug === slug)?.recording;
  const range = chosen ? span(chosen) : null;
  const [offset, setOffset] = useState<number | null>(null);
  const length = range ? range.to - range.from : 0;
  const at = offset === null ? length : Math.min(offset, length);
  const model = chosen && range ? replay(chosen, range.from + at) : null;
  return (
    <article className="page">
      <h1>Recordings</h1>
      <p>A recording replayed into the view model, as plain lists. Move the slider to see any moment.</p>
      <div className="controls-row">
        <Choice
          legend="Recording"
          name="recording"
          value={slug}
          onChange={(next) => {
            setSlug(next);
            setOffset(null);
          }}
          options={RECORDINGS.map((each) => ({ value: each.slug, label: each.recording.title ?? each.slug }))}
        />
        <label>
          Moment
          <input
            type="range"
            min={0}
            max={length}
            step={1}
            value={at}
            onChange={(event) => setOffset(Number(event.target.value))}
            aria-valuetext={`${formatElapsed(at)} in`}
          />
        </label>
        <output>{formatElapsed(at)}</output>
      </div>
      {model && (
        <>
          <h2>Runs</h2>
          <ul>
            {model.runs.map((run) => (
              <li key={run.id}>
                {run.title}: {run.state}
                {run.join ? `, joins with quorum “${run.join.quorum}”` : ''}
              </li>
            ))}
          </ul>
          <h2>Turns</h2>
          <ol className="outline">
            {model.turns.map((turn) => (
              <li key={turn.id}>
                <strong>{turn.speaker.name}</strong> ({turn.state}): {turn.text.slice(0, 160)}
                {turn.steps.length > 0 && (
                  <ul>
                    {turn.steps.map((step) => (
                      <li key={step.id}>
                        {step.label}: {step.state}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          <h2>Asks</h2>
          {model.asks.length === 0 ? (
            <p>None.</p>
          ) : (
            <ul>
              {model.asks.map((ask) => (
                <li key={ask.id}>
                  {ask.says} ({ask.state})
                </li>
              ))}
            </ul>
          )}
          <h2>Documents</h2>
          {model.docs.length === 0 ? (
            <p>None.</p>
          ) : (
            <ul>
              {model.docs.map((doc) => (
                <li key={doc.id}>
                  {doc.title}:{' '}
                  {doc.sections
                    .map((section) => `${section.heading || 'Opening'} (${section.state})`)
                    .join(', ')}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </article>
  );
}
