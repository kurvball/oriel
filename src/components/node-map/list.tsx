import { Fragment } from 'react';
import { Markdown } from '../markdown/index.ts';
import { columnCount, type MapColumn, type MapLinks, type MapName, type MapNode } from './layout.ts';

export interface ListWords {
  changed: string;
  leadsTo: string;
  comesFrom: string;
  separator: string;
}

function Named({
  ids,
  names,
  separator,
  onOpen,
}: {
  ids: string[];
  names: ReadonlyMap<string, MapName>;
  separator: string;
  onOpen?: (id: string) => void;
}) {
  return ids.map((id, at) => {
    const named = names.get(id)!;
    return (
      <Fragment key={id}>
        {at > 0 && separator}
        {named.node && onOpen ? (
          <button type="button" data-slot="node-map-item-link" onClick={() => onOpen(id)}>
            {named.title}
          </button>
        ) : (
          named.title
        )}
      </Fragment>
    );
  });
}

export function MapList({
  nodes,
  columns,
  names,
  links,
  onOpen,
  said,
}: {
  nodes: MapNode[];
  columns: MapColumn[];
  names: ReadonlyMap<string, MapName>;
  links: ReadonlyMap<string, MapLinks>;
  onOpen?: (id: string) => void;
  said: ListWords;
}) {
  const grouped: MapNode[][] = Array.from({ length: columnCount(nodes, columns) }, () => []);
  for (const node of nodes) grouped[node.column]!.push(node);
  return (
    <div data-slot="node-map-list">
      {grouped.map((column, index) => {
        if (column.length === 0) return null;
        const shown = [...column].sort((a, b) => (a.row ?? 0) - (b.row ?? 0));
        const title = columns[index]?.title;
        return (
          <section key={index} data-slot="node-map-list-group">
            {title && <h3 data-slot="node-map-list-title">{title}</h3>}
            <ul data-slot="node-map-list-column">
              {shown.map((node) => {
                const to = links.get(node.id)?.to ?? [];
                const from = links.get(node.id)?.from ?? [];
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
                      {node.detail && ' '}
                      {node.detail && <span data-slot="node-map-item-detail">{node.detail}</span>}
                      {node.changed && ' '}
                      {node.changed && <span data-slot="node-map-item-changed">{said.changed}</span>}
                    </span>
                    {node.about && (
                      <span data-slot="node-map-item-about">
                        <Markdown text={node.about} profile="safe" />
                      </span>
                    )}
                    {to.length > 0 && (
                      <span data-slot="node-map-item-links" data-side="to">
                        {said.leadsTo}{' '}
                        <Named ids={to} names={names} separator={said.separator} onOpen={onOpen} />
                      </span>
                    )}
                    {from.length > 0 && (
                      <span data-slot="node-map-item-links" data-side="from">
                        {said.comesFrom}{' '}
                        <Named ids={from} names={names} separator={said.separator} onOpen={onOpen} />
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
