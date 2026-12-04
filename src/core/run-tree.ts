import type { Quorum, Run, RunState, ViewModel } from './model.ts';

export interface TreeNode {
  run: string;
  title: string;
  state: RunState;
  depth: number;
  lane: number;
  row: number;
  parent?: string;
  group?: string;
  quorum?: Quorum;
  reason?: string;
}

export interface TreeEdge {
  kind: 'fork' | 'join';
  from: string;
  to: string;
  quorum?: Quorum;
}

export interface RunTreeLayout {
  nodes: TreeNode[];
  edges: TreeEdge[];
  lanes: number;
  rows: number;
}

function stepOrder(model: Pick<ViewModel, 'turns'>): Map<string, number> {
  const order = new Map<string, number>();
  let at = 0;
  for (const turn of model.turns) {
    for (const step of turn.steps) {
      order.set(step.id, at);
      at += 1;
    }
  }
  return order;
}

export function runTree(model: Pick<ViewModel, 'runs' | 'turns'>): RunTreeLayout {
  const order = stepOrder(model);
  const known = new Set(model.runs.map((run) => run.id));
  const byParent = new Map<string | undefined, Run[]>();
  for (const run of model.runs) {
    const parent = run.parent && known.has(run.parent) ? run.parent : undefined;
    byParent.set(parent, [...(byParent.get(parent) ?? []), run]);
  }
  const rank = (run: Run): number =>
    run.fork?.step !== undefined
      ? (order.get(run.fork.step) ?? Number.MAX_SAFE_INTEGER)
      : Number.MAX_SAFE_INTEGER;
  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];
  const busy = new Set<number>();
  let lanes = 1;
  let row = 0;

  const groupsOf = (children: Run[]): Run[][] => {
    const groups = new Map<string, Run[]>();
    for (const child of [...children].sort(
      (x, y) => rank(x) - rank(y) || Date.parse(x.started) - Date.parse(y.started),
    )) {
      const key = child.fork?.group ?? child.id;
      groups.set(key, [...(groups.get(key) ?? []), child]);
    }
    return [...groups.values()];
  };

  const place = (run: Run, depth: number, lane: number) => {
    const node: TreeNode = { run: run.id, title: run.title, state: run.state, depth, lane, row };
    if (run.parent && known.has(run.parent)) node.parent = run.parent;
    if (run.fork?.group) node.group = run.fork.group;
    if (run.fork?.reason) node.reason = run.fork.reason;
    if (run.join) node.quorum = run.join.quorum;
    nodes.push(node);
    row += 1;
    for (const group of groupsOf(byParent.get(run.id) ?? [])) {
      const taken: number[] = [];
      for (let candidate = lane + 1; taken.length < group.length; candidate += 1) {
        if (!busy.has(candidate)) taken.push(candidate);
      }
      for (const each of taken) busy.add(each);
      lanes = Math.max(lanes, ...taken.map((each) => each + 1));
      group.forEach((child, index) => {
        edges.push({ kind: 'fork', from: run.id, to: child.id });
        place(child, depth + 1, taken[index]!);
        if (child.join)
          edges.push({ kind: 'join', from: child.id, to: child.join.into, quorum: child.join.quorum });
      });
      for (const each of taken) busy.delete(each);
    }
  };

  const roots = [...(byParent.get(undefined) ?? [])].sort(
    (x, y) => Date.parse(x.started) - Date.parse(y.started),
  );
  for (const root of roots) place(root, 0, 0);
  return { nodes, edges, lanes, rows: row };
}
