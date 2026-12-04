import { useMemo, useRef, type ReactNode } from 'react';
import { runTree, type Quorum, type Run, type Turn as TurnData, type TreeNode } from '../../core/index.ts';
import { useTreeFocus } from '../../primitives/useTreeFocus.ts';
import { useMeasuredRows, type MeasuredRows } from '../../primitives/useMeasuredRows.ts';
import { useWidth } from '../../primitives/useWidth.ts';
import { useWords } from '../../primitives/words.tsx';
import { StatusWord } from '../status-word/index.ts';

export interface RunTreeWords {
  label: string;
  joins: Record<Quorum, string>;
}

export const RUN_TREE_WORDS: RunTreeWords = {
  label: 'Runs',
  joins: {
    all: 'joins when every run beside it is done',
    each: 'joins as soon as it is done',
    none: 'joins without anyone waiting on it',
  },
};

export interface RunTreeProps {
  runs: Run[];
  turns?: TurnData[];
  layout?: 'tree' | 'list';
  selected?: string;
  onSelect?: (id: string) => void;
  words?: Partial<RunTreeWords>;
}

const LANE = 24;
const ROW = 40;
const NARROW = 480;

function endsOf(nodes: TreeNode[]): Map<string, number> {
  const ends = new Map<string, number>();
  for (let at = nodes.length - 1; at >= 0; at -= 1) {
    const node = nodes[at]!;
    const end = Math.max(node.row, ends.get(node.run) ?? node.row);
    ends.set(node.run, end);
    if (node.parent) ends.set(node.parent, Math.max(end, ends.get(node.parent) ?? 0));
  }
  return ends;
}

function Lanes({
  nodes,
  lanes,
  rows,
  measured,
}: {
  nodes: TreeNode[];
  lanes: number;
  rows: number;
  measured: MeasuredRows | null;
}) {
  const fit = measured !== null && measured.tops.length === rows ? measured : null;
  const top = (row: number) => (fit ? fit.tops[row]! : row * ROW);
  const bottom = (row: number) => (fit ? fit.bottoms[row]! : (row + 1) * ROW);
  const x = (lane: number) => lane * LANE + LANE / 2;
  const y = (row: number) => (top(row) + bottom(row)) / 2;
  const height = fit ? fit.height : rows * ROW;
  const at = new Map(nodes.map((node) => [node.run, node]));
  const ends = endsOf(nodes);
  const groupEnds = new Map<string, number>();
  for (const node of nodes)
    if (node.group && node.quorum === 'all') {
      const key = `${node.parent}:${node.group}`;
      groupEnds.set(key, Math.max(ends.get(node.run)!, groupEnds.get(key) ?? 0));
    }
  const shapes: ReactNode[] = [];
  for (const node of nodes) {
    const end = ends.get(node.run)!;
    const parent = node.parent ? at.get(node.parent) : undefined;
    const joinsAt =
      parent && node.group && node.quorum === 'all' ? groupEnds.get(`${node.parent}:${node.group}`)! : end;
    if (joinsAt > node.row)
      shapes.push(
        <line
          key={`${node.run}:spine`}
          data-slot="run-tree-spine"
          x1={x(node.lane)}
          y1={y(node.row)}
          x2={x(node.lane)}
          y2={y(parent && node.quorum ? joinsAt : end)}
        />,
      );
    if (parent) {
      shapes.push(
        <path
          key={`${node.run}:fork`}
          data-slot="run-tree-fork"
          d={`M ${x(parent.lane)} ${top(node.row)} C ${x(parent.lane)} ${y(node.row)}, ${x(node.lane)} ${top(node.row)}, ${x(node.lane)} ${y(node.row)}`}
        />,
      );
      if (node.quorum) {
        const from = y(joinsAt);
        const to = bottom(joinsAt);
        shapes.push(
          <path
            key={`${node.run}:join`}
            data-slot="run-tree-join"
            data-quorum={node.quorum}
            d={`M ${x(node.lane)} ${from} C ${x(node.lane)} ${to}, ${x(parent.lane)} ${from}, ${x(parent.lane)} ${to}`}
          />,
        );
      }
    }
    shapes.push(
      <circle
        key={`${node.run}:dot`}
        data-slot="run-tree-dot"
        data-state={node.state}
        cx={x(node.lane)}
        cy={y(node.row)}
        r={5}
      />,
    );
  }
  return (
    <svg
      data-slot="run-tree-lanes"
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${lanes * LANE} ${height}`}
      width={lanes * LANE}
      height={height}
    >
      {shapes}
    </svg>
  );
}

export function RunTree({ runs, turns = [], layout, selected, onSelect, words }: RunTreeProps) {
  const said = useWords('RunTree', RUN_TREE_WORDS, words);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const width = useWidth(box);
  const shown = layout ?? (width !== null && width < NARROW ? 'list' : 'tree');
  const tree = useMemo(() => runTree({ runs, turns }), [runs, turns]);
  const items = useMemo(
    () => tree.nodes.map((node) => ({ id: node.run, ...(node.parent && { parent: node.parent }) })),
    [tree],
  );
  const focus = useTreeFocus(items, onSelect);
  const rowsKey = useMemo(() => tree.nodes.map((node) => node.run).join('\n'), [tree]);
  const measured = useMeasuredRows(list, '[data-slot="run-tree-row"]', rowsKey);
  const siblingsOf = useMemo(() => {
    const groups = new Map<string | undefined, TreeNode[]>();
    for (const node of tree.nodes) groups.set(node.parent, [...(groups.get(node.parent) ?? []), node]);
    return groups;
  }, [tree]);
  const item = (node: TreeNode): ReactNode => {
    const set = siblingsOf.get(node.parent) ?? [node];
    return (
      <li
        key={node.run}
        role="treeitem"
        data-slot="run-tree-item"
        data-state={node.state}
        data-depth={node.depth}
        aria-level={node.depth + 1}
        aria-setsize={set.length}
        aria-posinset={set.indexOf(node) + 1}
        aria-selected={onSelect ? node.run === selected : undefined}
        tabIndex={node.run === focus.active ? 0 : -1}
        ref={focus.refFor(node.run)}
        onKeyDown={focus.onKeyDown}
        onFocus={() => focus.onFocus(node.run)}
        onClick={() => onSelect?.(node.run)}
      >
        <span data-slot="run-tree-row">
          <span data-slot="run-tree-title">{node.title}</span> <StatusWord status={node.state} />
          {node.quorum && <span data-slot="run-tree-joins"> {said.joins[node.quorum]}</span>}
        </span>
      </li>
    );
  };
  return (
    <div data-slot="run-tree" data-layout={shown} ref={box}>
      {shown === 'tree' && (
        <Lanes nodes={tree.nodes} lanes={tree.lanes} rows={tree.rows} measured={measured} />
      )}
      <ul role="tree" aria-label={said.label} data-slot="run-tree-list" ref={list}>
        {tree.nodes.map(item)}
      </ul>
    </div>
  );
}
