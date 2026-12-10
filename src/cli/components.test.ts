import { describe, expect, it } from 'vitest';
import { main } from './oriel.ts';

describe('oriel list and oriel show', () => {
  it('lists the components by group, as text or JSON', () => {
    const text = main(['list']);
    expect(text.code).toBe(0);
    expect(text.out).toContain('Conversation\n  LiveLine: ');
    const json = JSON.parse(main(['list', '--json', '--group', 'status']).out) as {
      v: number;
      components: { name: string; group: string; states: string[]; page: string }[];
    };
    expect(json.v).toBe(1);
    expect(new Set(json.components.map((each) => each.group))).toEqual(new Set(['Status']));
    expect(json.components.find((each) => each.name === 'StatusWord')).toMatchObject({
      page: '#/c/status-word',
    });
  });

  it('shows one component, whatever its case, with its props, words, slots and states', () => {
    const shown = JSON.parse(main(['show', 'figure', '--json']).out) as {
      name: string;
      props: { name: string; required: boolean }[];
      words: { name: string }[];
      slots: string[];
      states: { name: string; page: string }[];
    };
    expect(shown.name).toBe('Figure');
    expect(shown.props.find((prop) => prop.name === 'alt')).toMatchObject({ required: true });
    expect(shown.words.map((word) => word.name)).toEqual(['blocked']);
    expect(shown.slots).toContain('figure');
    expect(shown.states[0]).toEqual({ name: 'Image', page: '#/c/figure/image' });
    expect(main(['show', 'Figure']).out).toContain('Props:\n  alt: string. What it shows, in words');
  });

  it('refuses what it doesn’t know', () => {
    expect(main(['show', 'Nope'])).toMatchObject({
      code: 1,
      err: expect.stringContaining('oriel list names them'),
    });
    expect(main(['show']).code).toBe(2);
    expect(main(['list', '--everything']).code).toBe(2);
    expect(main(['list', '--group']).code).toBe(2);
    expect(main(['list', 'Thread']).code).toBe(2);
    expect(main(['list', '--group', 'Widgets'])).toMatchObject({
      code: 1,
      err: expect.stringContaining(
        'the groups are Code pages, Comparisons, Conversation, Decisions, Documents, Runs, Status, Tries or Work links',
      ),
    });
    expect(main(['mcp', 'extra'])).toMatchObject({ code: 2, err: expect.stringContaining('not “extra”') });
  });
});
