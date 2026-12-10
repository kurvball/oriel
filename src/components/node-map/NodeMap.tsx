import { useId, useMemo, useState } from 'react';
import { useWords } from '../../primitives/words.tsx';
import { Canvas } from './canvas.tsx';
import { cleanNodes, layoutOf, linksOf, type MapColumn, type MapEdge, type MapNode } from './layout.ts';
import { MapList } from './list.tsx';

export interface NodeMapWords {
  label: string;
  hint: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  more: (count: number) => string;
  showAll: string;
  fewer: string;
  changed: string;
  loading: string;
  empty: string;
  tooBig: (count: number) => string;
  leadsTo: string;
  comesFrom: string;
  between: string;
  separator: string;
}

export const NODE_MAP_WORDS: NodeMapWords = {
  label: 'Map',
  hint: 'Arrow keys move between the cards, and Enter opens one. Drag to move the map, + and − zoom, and 0 fits it.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit',
  more: (count) => `${count} more`,
  showAll: 'Show them all',
  fewer: 'Show fewer',
  changed: 'Changed',
  loading: 'Loading the map…',
  empty: 'Nothing to map yet.',
  tooBig: (count) => `${count} cards are too many to draw, so they are listed.`,
  leadsTo: 'Leads to',
  comesFrom: 'Comes from',
  between: ' · ',
  separator: ', ',
};

export interface NodeMapProps {
  nodes: MapNode[];
  edges?: MapEdge[];
  columns?: MapColumn[];
  layout?: 'map' | 'list';
  lines?: 'all' | 'near';
  start?: 'readable' | 'fit';
  focused?: string | null;
  onFocusChange?: (id: string | null) => void;
  opened?: (string | number)[];
  onOpenedChange?: (opened: (string | number)[]) => void;
  fold?: number;
  most?: number;
  loading?: boolean;
  onOpen?: (id: string) => void;
  words?: Partial<NodeMapWords>;
}

const FOLD = 9;
const MOST = 400;
const NONE: never[] = [];

export function NodeMap({
  nodes,
  edges = NONE,
  columns = NONE,
  layout = 'map',
  lines = 'all',
  start = 'readable',
  focused,
  onFocusChange,
  opened,
  onOpenedChange,
  fold = FOLD,
  most = MOST,
  loading = false,
  onOpen,
  words,
}: NodeMapProps) {
  const said = useWords('NodeMap', NODE_MAP_WORDS, words);
  const hint = useId();
  const [openedHere, setOpenedHere] = useState<(string | number)[]>(NONE);
  const open = opened ?? openedHere;
  const clean = useMemo(() => cleanNodes(nodes), [nodes]);
  const named = useMemo(() => linksOf(clean, edges, columns), [clean, edges, columns]);
  const tooBig = clean.length > most;
  const listed = layout === 'list' || tooBig;
  const drawn = useMemo(
    () => (loading || listed ? null : layoutOf(clean, edges, columns, new Set(open), fold)),
    [loading, listed, clean, edges, columns, open, fold],
  );
  const state = loading ? 'loading' : clean.length === 0 ? 'empty' : tooBig ? 'too-big' : 'ready';
  const mapped = state === 'ready' && !listed && drawn !== null;
  return (
    <div
      data-slot="node-map"
      data-state={state}
      data-layout={listed ? 'list' : 'map'}
      role="group"
      aria-label={said.label}
      aria-busy={loading || undefined}
      aria-describedby={mapped ? hint : undefined}
      aria-keyshortcuts={mapped ? '+ - 0 Escape' : undefined}
    >
      {state === 'loading' ? (
        <p data-slot="node-map-note">{said.loading}</p>
      ) : state === 'empty' ? (
        <p data-slot="node-map-note">{said.empty}</p>
      ) : !mapped || drawn === null ? (
        <>
          {tooBig && <p data-slot="node-map-note">{said.tooBig(clean.length)}</p>}
          <MapList
            nodes={clean}
            columns={columns}
            names={named.names}
            links={named.links}
            onOpen={onOpen}
            said={said}
          />
        </>
      ) : (
        <Canvas
          drawn={drawn}
          names={named.names}
          links={named.links}
          lines={lines}
          start={start}
          hint={hint}
          focused={focused}
          onFocusChange={onFocusChange}
          onOpen={onOpen}
          onStack={(key, show) => {
            const next = show
              ? [...open.filter((each) => each !== key), key]
              : open.filter((each) => each !== key);
            setOpenedHere(next);
            onOpenedChange?.(next);
          }}
          said={said}
        />
      )}
    </div>
  );
}
