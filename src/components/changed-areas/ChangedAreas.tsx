import type { ReactNode } from 'react';
import { useWords } from '../../primitives/words.tsx';

export interface ChangedArea {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
}

export interface ChangedAreasWords {
  summary: (count: number, labels: string[]) => string;
}

export const CHANGED_AREAS_WORDS: ChangedAreasWords = {
  summary: (count, labels) =>
    `${count} ${count === 1 ? 'area' : 'areas'} changed${labels.length > 0 ? `: ${labels.join('; ')}` : ''}.`,
};

export interface ChangedAreasProps {
  width: number;
  height: number;
  areas: ChangedArea[];
  children?: ReactNode;
  words?: Partial<ChangedAreasWords>;
}

const labelsOf = (areas: ChangedArea[]): string[] =>
  areas.flatMap((area) => (area.label ? [area.label] : []));

export function ChangedAreas({ width, height, areas, children, words }: ChangedAreasProps) {
  const said = useWords('ChangedAreas', CHANGED_AREAS_WORDS, words);
  return (
    <div data-slot="changed-areas" data-changed={areas.length > 0 || undefined}>
      {children}
      {areas.length > 0 && (
        <svg
          data-slot="changed-areas-boxes"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {areas.map((area, at) => (
            <rect
              key={at}
              data-slot="changed-areas-box"
              x={area.x}
              y={area.y}
              width={area.width}
              height={area.height}
            />
          ))}
        </svg>
      )}
      {areas.length > 0 && (
        <span data-slot="changed-areas-summary" data-oriel-hidden="">
          {said.summary(areas.length, labelsOf(areas))}
        </span>
      )}
    </div>
  );
}
