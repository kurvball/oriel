import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { main } from './oriel.ts';
import { answer, called, PROTOCOL } from './mcp.ts';

type Json = Record<string, unknown>;

const served = (lines: unknown[]): Map<unknown, Json> => {
  const ran = spawnSync(process.execPath, [fileURLToPath(new URL('./oriel.ts', import.meta.url)), 'mcp'], {
    input: lines.map((line) => (typeof line === 'string' ? line : JSON.stringify(line))).join('\n') + '\n',
    encoding: 'utf8',
  });
  return new Map(
    ran.stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as Json)
      .map((each) => [each.id, each]),
  );
};

describe('oriel mcp', () => {
  it('says who it is, and answers every tool over stdio with JSON its listed schema takes', () => {
    const said = served([
      { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: PROTOCOL } },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list', arguments: { group: 'Runs' } } },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'show', arguments: { name: 'Thread' } },
      },
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'record',
          arguments: { transcript: 'test/fixtures/transcripts/forked/session.jsonl' },
        },
      },
    ]);
    expect(said.get(0)!.result).toMatchObject({ serverInfo: { name: 'oriel' }, capabilities: { tools: {} } });
    const tools = (said.get(1)!.result as { tools: Json[] }).tools;
    expect(tools.map((tool) => tool.name)).toEqual(['list', 'show', 'record']);
    const ajv = new Ajv2020({ strict: false, validateFormats: false });
    for (const [id, name] of [
      [2, 'list'],
      [3, 'show'],
      [4, 'record'],
    ] as const) {
      const schema = tools.find((tool) => tool.name === name)!.outputSchema as Json;
      expect(JSON.stringify(schema)).not.toContain('$ref');
      const result = said.get(id)!.result as Json;
      expect(result.isError, name).toBe(false);
      const valid = ajv.compile(schema);
      expect(valid(result.structuredContent), `${name}: ${JSON.stringify(valid.errors)}`).toBe(true);
    }
  });

  it('refuses what a command refuses, and keeps serving through a bad message or a throw', () => {
    expect(called('show', { name: 'Nope' }, main)).toMatchObject({ isError: true });
    expect(called('show', {}, main)).toMatchObject({
      isError: true,
      content: [{ text: 'show needs name.' }],
    });
    expect(
      called('list', {}, () => {
        throw new Error('boom');
      }),
    ).toMatchObject({ isError: true, content: [{ text: "list couldn't run: boom" }] });
    expect(answer(null, '1.0.0', main)).toMatchObject({ error: { code: -32600 } });
    const said = served(['null', { jsonrpc: '2.0', id: 1, method: 'ping' }]);
    expect(said.get(1)).toMatchObject({ result: {} });
  });
});
