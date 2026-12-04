import { describe, expect, it } from 'vitest';
import type { Run } from '@kurvball/acta';
import { runTree } from './run-tree.ts';

const at = '2026-01-15T12:00:00Z';
const run = (id: string, parent?: string, group?: string, step?: string): Run => ({
  id,
  title: id,
  state: 'done',
  started: at,
  ...(parent && {
    parent,
    fork: { reason: id, ...(group && { group }), ...(step && { step }) },
    join: { into: parent, quorum: 'all' as const },
  }),
});

describe('runTree', () => {
  it('gives siblings forked together their own lanes, and reuses a lane once its group is done', () => {
    const layout = runTree({
      runs: [
        run('lead'),
        run('a', 'lead', 'g1', 's1'),
        run('b', 'lead', 'g1', 's2'),
        run('c', 'lead', 'g2', 's3'),
      ],
      turns: [
        {
          id: 't',
          run: 'lead',
          speaker: { kind: 'agent', name: 'C' },
          text: '',
          state: 'done',
          attachments: [],
          started: at,
          steps: ['s1', 's2', 's3'].map((id) => ({
            id,
            kind: 'tool' as const,
            label: id,
            state: 'ok' as const,
            started: at,
          })),
        },
      ],
    });
    expect(layout.nodes.map((node) => [node.run, node.lane, node.row, node.depth])).toEqual([
      ['lead', 0, 0, 0],
      ['a', 1, 1, 1],
      ['b', 2, 2, 1],
      ['c', 1, 3, 1],
    ]);
    expect(layout.lanes).toBe(3);
    expect(layout.edges.filter((edge) => edge.kind === 'join').map((edge) => edge.from)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('orders forks by the parent’s steps, never by clock, and nests a fork inside a fork', () => {
    const later = { ...run('first', 'lead', 'g1', 's1'), started: '2026-01-15T13:00:00Z' };
    const layout = runTree({
      runs: [run('lead'), run('second', 'lead', 'g2', 's2'), later, run('inner', 'first', 'g3')],
      turns: [
        {
          id: 't',
          run: 'lead',
          speaker: { kind: 'agent', name: 'C' },
          text: '',
          state: 'done',
          attachments: [],
          started: at,
          steps: ['s1', 's2'].map((id) => ({
            id,
            kind: 'tool' as const,
            label: id,
            state: 'ok' as const,
            started: at,
          })),
        },
      ],
    });
    expect(layout.nodes.map((node) => node.run)).toEqual(['lead', 'first', 'inner', 'second']);
    expect(layout.nodes.find((node) => node.run === 'inner')?.lane).toBe(2);
  });

  it('treats a run whose parent is missing as a root', () => {
    expect(runTree({ runs: [run('orphan', 'gone')], turns: [] }).nodes[0]).toMatchObject({
      run: 'orphan',
      depth: 0,
      lane: 0,
    });
  });

  it('places every run when parents loop, the runs in the loop as roots', () => {
    const tree = runTree({
      runs: [run('self', 'self'), run('a', 'b'), run('b', 'a'), run('c', 'a')],
      turns: [],
    });
    expect(tree.nodes.map((node) => [node.run, node.depth])).toEqual([
      ['self', 0],
      ['a', 0],
      ['c', 1],
      ['b', 0],
    ]);
  });
});
