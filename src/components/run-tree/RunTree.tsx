import { useMemo, useRef, type ReactNode } from 'react';
import { runTree, type Quorum, type Run, type Turn as TurnData, type TreeNode } from '../../core/index.ts';
import { useTreeFocus } from '../../primitives/useTreeFocus.ts';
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

function Lanes({ nodes, lanes, rows }: { nodes: TreeNode[]; lanes: number; rows: number }) {
  const x = (lane: number) => lane * LANE + LANE / 2;
  const y = (row: number) => row * ROW + ROW / 2;
  const at = new Map(nodes.map((node) => [node.run, node]));
  const lastRow = (id: string): number => {
    const own = at.get(id)!;
    const kids = nodes.filter((node) => node.parent === id);
    return kids.length === 0 ? own.row : Math.max(own.row, ...kids.map((kid) => lastRow(kid.run)));
  };
  const shapes: ReactNode[] = [];
  for (const node of nodes) {
    const end = lastRow(node.run);
    if (end > node.row)
      shapes.push(
        <line
          key={`${node.run}:spine`}
          data-slot="run-tree-spine"
          x1={x(node.lane)}
          y1={y(node.row)}
          x2={x(node.lane)}
          y2={y(end)}
        />,
      );
    const parent = node.parent ? at.get(node.parent) : undefined;
    if (parent) {
      shapes.push(
        <path
          key={`${node.run}:fork`}
          data-slot="run-tree-fork"
          d={`M ${x(parent.lane)} ${y(node.row) - ROW / 2} C ${x(parent.lane)} ${y(node.row)}, ${x(node.lane)} ${y(node.row) - ROW / 2}, ${x(node.lane)} ${y(node.row)}`}
        />,
      );
      if (node.quorum) {
        const back = y(lastRow(node.run)) + ROW / 2;
        shapes.push(
          <path
            key={`${node.run}:join`}
            data-slot="run-tree-join"
            data-quorum={node.quorum}
            d={`M ${x(node.lane)} ${y(lastRow(node.run))} C ${x(node.lane)} ${back}, ${x(parent.lane)} ${y(lastRow(node.run))}, ${x(parent.lane)} ${back}`}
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
      viewBox={`0 0 ${lanes * LANE} ${rows * ROW}`}
      width={lanes * LANE}
      height={rows * ROW}
    >
      {shapes}
    </svg>
  );
}

export function RunTree({ runs, turns = [], layout, selected, onSelect, words }: RunTreeProps) {
  const said = useWords('RunTree', RUN_TREE_WORDS, words);
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const shown = layout ?? (width !== null && width < NARROW ? 'list' : 'tree');
  const tree = useMemo(() => runTree({ runs, turns }), [runs, turns]);
  const items = useMemo(
    () => tree.nodes.map((node) => ({ id: node.run, ...(node.parent && { parent: node.parent }) })),
    [tree],
  );
  const focus = useTreeFocus(items, onSelect);
  const childrenOf = (id: string | undefined) => tree.nodes.filter((node) => node.parent === id);
  const item = (node: TreeNode): ReactNode => {
    const kids = childrenOf(node.run);
    return (
      <li
        key={node.run}
        role="treeitem"
        data-slot="run-tree-item"
        data-state={node.state}
        aria-level={node.depth + 1}
        aria-expanded={kids.length > 0 ? true : undefined}
        aria-selected={onSelect ? node.run === selected : undefined}
        tabIndex={node.run === focus.active ? 0 : -1}
        ref={focus.refFor(node.run)}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget) focus.onKeyDown(event);
        }}
        onFocus={(event) => {
          if (event.target === event.currentTarget) focus.onFocus(node.run);
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect?.(node.run);
        }}
      >
        <span data-slot="run-tree-row">
          <span data-slot="run-tree-title">{node.title}</span> <StatusWord status={node.state} />
          {node.quorum && <span data-slot="run-tree-joins"> {said.joins[node.quorum]}</span>}
        </span>
        {kids.length > 0 && (
          <ul role="group" data-slot="run-tree-group">
            {kids.map(item)}
          </ul>
        )}
      </li>
    );
  };
  return (
    <div data-slot="run-tree" data-layout={shown} ref={box}>
      {shown === 'tree' && <Lanes nodes={tree.nodes} lanes={tree.lanes} rows={tree.rows} />}
      <ul role="tree" aria-label={said.label} data-slot="run-tree-list">
        {childrenOf(undefined).map(item)}
      </ul>
    </div>
  );
}
