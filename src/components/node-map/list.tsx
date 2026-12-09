import { Fragment } from 'react';
import { Markdown } from '../markdown/index.ts';
import type { MapColumn, MapEdge, MapNode } from './layout.ts';

export interface ListWords {
  changed: string;
  leadsTo: string;
  comesFrom: string;
}

function Named({
  ids,
  names,
  onOpen,
}: {
  ids: string[];
  names: ReadonlyMap<string, { title: string; node: boolean }>;
  onOpen?: (id: string) => void;
}) {
  return ids.map((id, at) => {
    const named = names.get(id);
    return (
      <Fragment key={id}>
        {at > 0 && ', '}
        {named?.node && onOpen ? (
          <button type="button" data-slot="node-map-item-link" onClick={() => onOpen(id)}>
            {named.title}
          </button>
        ) : (
          (named?.title ?? id)
        )}
      </Fragment>
    );
  });
}

export function MapList({
  nodes,
  edges,
  columns,
  onOpen,
  said,
}: {
  nodes: MapNode[];
  edges: MapEdge[];
  columns: MapColumn[];
  onOpen?: (id: string) => void;
  said: ListWords;
}) {
  const count = Math.max(columns.length, ...nodes.map((node) => node.column + 1), 1);
  const names = new Map<string, { title: string; node: boolean }>([
    ...columns.flatMap((column) =>
      column.id && column.title ? [[column.id, { title: column.title, node: false }] as const] : [],
    ),
    ...nodes.map((node) => [node.id, { title: node.title, node: true }] as const),
  ]);
  const heavier = [...edges].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
  const linked = (id: string, side: 'from' | 'to') => [
    ...new Set(
      heavier
        .filter((edge) => edge[side === 'from' ? 'to' : 'from'] === id && edge[side] !== id)
        .map((edge) => edge[side]),
    ),
  ];
  return (
    <div data-slot="node-map-list">
      {Array.from({ length: count }, (_, index) => {
        const column = columns[index];
        const shown = nodes
          .filter((node) => node.column === index)
          .sort((a, b) => (a.row ?? 0) - (b.row ?? 0));
        if (shown.length === 0) return null;
        const items = (
          <ul data-slot="node-map-list-column">
            {shown.map((node) => {
              const to = linked(node.id, 'to');
              const from = linked(node.id, 'from');
              return (
                <li
                  key={node.id}
                  data-slot="node-map-item"
                  data-kind={node.kind}
                  data-outside={node.outside || undefined}
                  data-changed={node.changed || undefined}
                >
                  <span data-slot="node-map-item-head">
                    {onOpen ? (
                      <button
                        type="button"
                        data-slot="node-map-item-open"
                        aria-current={node.current || undefined}
                        onClick={() => onOpen(node.id)}
                      >
                        {node.title}
                      </button>
                    ) : (
                      <span data-slot="node-map-item-title">{node.title}</span>
                    )}
                    {node.detail && <span data-slot="node-map-item-detail">{node.detail}</span>}
                    {node.changed && <span data-slot="node-map-item-changed">{said.changed}</span>}
                  </span>
                  {node.about && (
                    <span data-slot="node-map-item-about">
                      <Markdown text={node.about} profile="safe" />
                    </span>
                  )}
                  {to.length > 0 && (
                    <span data-slot="node-map-item-links" data-side="to">
                      {said.leadsTo} <Named ids={to} names={names} onOpen={onOpen} />
                    </span>
                  )}
                  {from.length > 0 && (
                    <span data-slot="node-map-item-links" data-side="from">
                      {said.comesFrom} <Named ids={from} names={names} onOpen={onOpen} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        );
        return (
          <section key={column?.id ?? index} data-slot="node-map-list-group">
            {column?.title && <h3 data-slot="node-map-list-title">{column.title}</h3>}
            {items}
          </section>
        );
      })}
    </div>
  );
}
