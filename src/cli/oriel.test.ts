import { describe, expect, it } from 'vitest';
import { main, USAGE } from './oriel.ts';

const forked = 'test/fixtures/transcripts/forked/session.jsonl';

describe('oriel', () => {
  it('prints its usage, its version, and refuses what it doesn’t know', () => {
    expect(main(['help'])).toEqual({ code: 0, out: `${USAGE}\n`, err: '' });
    expect(main([]).code).toBe(2);
    expect(main(['--version']).out).toMatch(/^\d+\.\d+\.\d+\n$/);
    expect(main(['replay'])).toMatchObject({
      code: 2,
      err: expect.stringContaining('oriel has no command “replay”'),
    });
    expect(main(['record', forked, '--loud'])).toMatchObject({
      code: 2,
      err: expect.stringContaining('no option --loud'),
    });
    expect(main(['record'])).toMatchObject({ code: 2, err: expect.stringContaining('needs a transcript') });
    expect(main(['record', forked, '--title'])).toMatchObject({ code: 2 });
    expect(main(['record', 'nowhere.jsonl'])).toEqual({
      code: 1,
      out: '',
      err: "nowhere.jsonl doesn't exist.\n",
    });
    expect(main(['record', 'README.md'])).toMatchObject({
      code: 1,
      err: expect.stringContaining('holds no JSON lines'),
    });
  });

  it('records a transcript and its sub-agents, scrubbed, and says what it did', () => {
    const said = main(['record', forked, '--title', 'Two checkouts', '--compact']);
    expect(said.code).toBe(0);
    const recording = JSON.parse(said.out) as { title: string; events: { type: string }[] };
    expect(recording.title).toBe('Two checkouts');
    expect(said.out).not.toContain('/home/robin');
    expect(said.out.trim().split('\n')).toHaveLength(1);
    expect(said.err).toBe(
      'Recorded 6 turns, 5 steps and 2 sub-agents from session.jsonl.\nScrubbed 3 home paths, 0 email addresses and 0 secrets.\n',
    );
  });

  it('counts what it scrubbed', () => {
    const said = main(['record', 'test/fixtures/transcripts/trouble/session.jsonl', '--details']);
    expect(said.err).toContain('Scrubbed 1 home path, 1 email address and 2 secrets.');
    expect(said.out).not.toContain('made-up-token-for-tests');
    expect(said.out).not.toContain('robin@example.com');
  });
});
