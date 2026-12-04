import { useId, useState, type ReactNode } from 'react';
import { useWords } from '../../primitives/words.tsx';
import { ChangedAreas, CHANGED_AREAS_WORDS, type ChangedArea } from '../changed-areas/index.ts';

export interface ComparisonShot {
  src: string;
  alt: string;
  width: number;
  height: number;
  areas?: ChangedArea[];
}

export interface ComparisonLive {
  node: ReactNode;
  label: string;
}

export type ComparisonSide = ComparisonShot | ComparisonLive;

export type ComparisonMode = 'side-by-side' | 'slider' | 'overlay';

export interface ComparisonWords {
  mode: string;
  modes: Record<ComparisonMode, string>;
  base: string;
  head: string;
  noBase: string;
  noHead: string;
  needsShots: string;
  split: string;
  fade: string;
  picture: (base: string, head: string) => string;
  sizes: (base: ComparisonSize, head: ComparisonSize) => string;
}

export interface ComparisonSize {
  width: number;
  height: number;
}

export const COMPARISON_WORDS: ComparisonWords = {
  mode: 'Compare as',
  modes: { 'side-by-side': 'Side by side', slider: 'Slider', overlay: 'Overlay' },
  base: 'Base',
  head: 'Head',
  noBase: 'Not on the base',
  noHead: 'Not on the head',
  needsShots: 'Slider and overlay need a screenshot on both sides.',
  split: 'Where the base gives way to the head',
  fade: 'Head’s opacity',
  picture: (base, head) => `Base, ${base}; head, ${head}`,
  sizes: (base, head) =>
    `Sizes differ: the base is ${base.width} × ${base.height}, the head ${head.width} × ${head.height}.`,
};

export interface ComparisonProps {
  base: ComparisonSide | null;
  head: ComparisonSide | null;
  caption?: string;
  mode?: ComparisonMode;
  defaultMode?: ComparisonMode;
  onModeChange?: (mode: ComparisonMode) => void;
  split?: number;
  defaultSplit?: number;
  onSplitChange?: (split: number) => void;
  fade?: number;
  defaultFade?: number;
  onFadeChange?: (fade: number) => void;
  words?: Partial<ComparisonWords>;
}

const MODES: ComparisonMode[] = ['side-by-side', 'slider', 'overlay'];

const isShot = (side: ComparisonSide | null): side is ComparisonShot => side !== null && 'src' in side;

const within = (value: number): number => Math.min(100, Math.max(0, value));

function Frame({ side, missing }: { side: ComparisonSide | null; missing: string }) {
  if (side === null) return <p data-slot="comparison-missing">{missing}</p>;
  if (!isShot(side))
    return (
      <div data-slot="comparison-frame" data-live="" role="group" aria-label={side.label}>
        {side.node}
      </div>
    );
  return (
    <div data-slot="comparison-frame">
      <ChangedAreas width={side.width} height={side.height} areas={side.areas ?? []}>
        <img
          data-slot="comparison-image"
          src={side.src}
          alt={side.alt}
          width={side.width}
          height={side.height}
        />
      </ChangedAreas>
    </div>
  );
}

function Boxes({ shot, side }: { shot: ComparisonShot; side: 'base' | 'head' }) {
  return (shot.areas ?? []).map((area, at) => (
    <rect
      key={at}
      data-slot="comparison-area"
      data-side={side}
      x={area.x}
      y={area.y}
      width={area.width}
      height={area.height}
    />
  ));
}

function Picture({
  base,
  head,
  slider,
  split,
  fade,
  label,
}: {
  base: ComparisonShot;
  head: ComparisonShot;
  slider: boolean;
  split: number;
  fade: number;
  label: string;
}) {
  const width = Math.max(base.width, head.width);
  const height = Math.max(base.height, head.height);
  const at = (width * split) / 100;
  const image = (shot: ComparisonShot) => (
    <image data-slot="comparison-picture-image" href={shot.src} width={shot.width} height={shot.height} />
  );
  return (
    <svg data-slot="comparison-picture" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {slider ? (
        <>
          <svg data-slot="comparison-layer" data-side="base" width={at} height={height}>
            {image(base)}
            <Boxes shot={base} side="base" />
          </svg>
          <svg
            data-slot="comparison-layer"
            data-side="head"
            x={at}
            width={width - at}
            height={height}
            viewBox={`${at} 0 ${width - at} ${height}`}
          >
            {image(head)}
            <Boxes shot={head} side="head" />
          </svg>
          <line data-slot="comparison-divider" x1={at} x2={at} y1={0} y2={height} />
        </>
      ) : (
        <>
          <g data-slot="comparison-layer" data-side="base">
            {image(base)}
          </g>
          <g data-slot="comparison-layer" data-side="head" opacity={fade / 100}>
            {image(head)}
          </g>
          <Boxes shot={base} side="base" />
          <Boxes shot={head} side="head" />
        </>
      )}
    </svg>
  );
}

function Summaries({
  base,
  head,
  words,
}: {
  base: ComparisonShot;
  head: ComparisonShot;
  words: ComparisonWords;
}) {
  const summary = useWords('ChangedAreas', CHANGED_AREAS_WORDS).summary;
  return [['base', base] as const, ['head', head] as const].map(([side, shot]) => {
    const areas = shot.areas ?? [];
    if (areas.length === 0) return null;
    const labels = areas.flatMap((area) => (area.label ? [area.label] : []));
    return (
      <span key={side} data-slot="comparison-areas" data-side={side} data-oriel-hidden="">
        {`${words[side]}: ${summary(areas.length, labels)}`}
      </span>
    );
  });
}

export function Comparison(props: ComparisonProps) {
  const { base, head, caption } = props;
  const said = useWords('Comparison', COMPARISON_WORDS, props.words);
  const id = useId();
  const [modeHere, setMode] = useState<ComparisonMode>(props.defaultMode ?? 'side-by-side');
  const [splitHere, setSplit] = useState(props.defaultSplit ?? 50);
  const [fadeHere, setFade] = useState(props.defaultFade ?? 50);
  const both = isShot(base) && isShot(head);
  const chosen = props.mode ?? modeHere;
  const mode = both ? chosen : 'side-by-side';
  const split = within(props.split ?? splitHere);
  const fade = within(props.fade ?? fadeHere);
  const choose = (next: ComparisonMode) => {
    setMode(next);
    props.onModeChange?.(next);
  };
  const missing =
    base === null && head === null ? 'both' : base === null ? 'base' : head === null ? 'head' : undefined;
  const changed = [base, head].some((side) => isShot(side) && (side.areas ?? []).length > 0);
  const sizes = both
    ? base.width === head.width && base.height === head.height
      ? 'same'
      : 'differ'
    : undefined;
  return (
    <figure
      data-slot="comparison"
      data-mode={mode}
      data-sizes={sizes}
      data-missing={missing}
      data-changed={changed || undefined}
    >
      {caption && <figcaption data-slot="comparison-caption">{caption}</figcaption>}
      <fieldset data-slot="comparison-modes" aria-describedby={both ? undefined : `${id}-why`}>
        <legend data-slot="comparison-modes-label">{said.mode}</legend>
        {MODES.map((each) => (
          <label key={each} data-slot="comparison-mode">
            <input
              type="radio"
              name={`${id}-mode`}
              value={each}
              checked={mode === each}
              disabled={each !== 'side-by-side' && !both}
              onChange={() => choose(each)}
            />
            {said.modes[each]}
          </label>
        ))}
      </fieldset>
      {!both && (
        <p data-slot="comparison-why" data-oriel-reason="" id={`${id}-why`}>
          {said.needsShots}
        </p>
      )}
      {both && sizes === 'differ' && (
        <p data-slot="comparison-sizes" data-oriel-reason="">
          {said.sizes(base, head)}
        </p>
      )}
      {mode === 'side-by-side' || !both ? (
        <div data-slot="comparison-sides">
          <div data-slot="comparison-side" data-side="base">
            <p data-slot="comparison-side-label">{said.base}</p>
            <Frame side={base} missing={said.noBase} />
          </div>
          <div data-slot="comparison-side" data-side="head">
            <p data-slot="comparison-side-label">{said.head}</p>
            <Frame side={head} missing={said.noHead} />
          </div>
        </div>
      ) : (
        <>
          <div data-slot="comparison-ends" aria-hidden="true">
            <span data-slot="comparison-end">{said.base}</span>
            <span data-slot="comparison-end">{said.head}</span>
          </div>
          <div data-slot="comparison-stage">
            <Picture
              base={base}
              head={head}
              slider={mode === 'slider'}
              split={split}
              fade={fade}
              label={said.picture(base.alt, head.alt)}
            />
            {mode === 'slider' && (
              <input
                data-slot="comparison-split"
                type="range"
                min={0}
                max={100}
                value={split}
                aria-label={said.split}
                onChange={(event) => {
                  const next = Number(event.currentTarget.value);
                  setSplit(next);
                  props.onSplitChange?.(next);
                }}
              />
            )}
          </div>
          {mode === 'overlay' && (
            <label data-slot="comparison-fade">
              <span data-slot="comparison-fade-label">{said.fade}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={fade}
                onChange={(event) => {
                  const next = Number(event.currentTarget.value);
                  setFade(next);
                  props.onFadeChange?.(next);
                }}
              />
            </label>
          )}
          <Summaries base={base} head={head} words={said} />
        </>
      )}
    </figure>
  );
}
