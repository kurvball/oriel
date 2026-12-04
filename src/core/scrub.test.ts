import { describe, expect, it } from 'vitest';
import { noneScrubbed, scrubJson, scrubText } from './scrub.ts';

const made = (prefix: string, length: number) =>
  `${prefix}${'x7Q2'.repeat(Math.ceil(length / 4)).slice(0, length)}`;

describe('scrubText', () => {
  it('replaces tokens of known shapes, whatever surrounds them', () => {
    const shapes = [
      made(['sk', 'ant', 'api03-'].join('-'), 40),
      made(['gh', 'p_'].join(''), 36),
      made(['github', 'pat_'].join('_'), 60),
      made(['AK', 'IA'].join(''), 16).toUpperCase(),
      made(['xox', 'b-'].join(''), 24),
      `${made(['ey', 'J'].join(''), 20)}.${made('', 20)}.${made('', 20)}`,
      ['-----BEGIN', 'PRIVATE KEY-----\nabc\n-----END', 'PRIVATE KEY-----'].join(' '),
    ];
    for (const shape of shapes) {
      const counts = noneScrubbed();
      expect(scrubText(`before ${shape} after`, counts)).toBe('before [secret] after');
      expect(counts.secrets).toBe(1);
    }
  });

  it('replaces a secret given to a name that says it is one, and a bearer token', () => {
    const counts = noneScrubbed();
    expect(scrubText('export API_TOKEN=made-up-token-for-tests && run', counts)).toBe(
      'export API_TOKEN=[secret] && run',
    );
    expect(scrubText('password: "hunter2hunter2"', counts)).toBe('password: "[secret]"');
    expect(scrubText('Authorization: Bearer abcdefghijklmnop1234', counts)).toBe(
      'Authorization: Bearer [secret]',
    );
    expect(counts.secrets).toBe(3);
  });

  it('replaces email addresses and home folders, and leaves the rest', () => {
    const counts = noneScrubbed();
    expect(scrubText('robin@example.com wrote /home/robin/shop/a.ts and /Users/ada/x', counts)).toBe(
      '[email] wrote ~/shop/a.ts and ~/x',
    );
    expect(scrubText('C:\\Users\\ada\\shop', counts)).toBe('~\\shop');
    expect(counts).toEqual({ paths: 3, emails: 1, secrets: 0 });
    expect(scrubText('Read apps/web/basket/total.ts')).toBe('Read apps/web/basket/total.ts');
  });

  it('scrubs every string in a JSON value, keys left alone', () => {
    const counts = noneScrubbed();
    const value = { by: 'robin@example.com', list: ['/home/robin/a', 3, null, { deep: 'ok' }] };
    expect(scrubJson(value, counts)).toEqual({ by: '[email]', list: ['~/a', 3, null, { deep: 'ok' }] });
    expect(counts).toEqual({ paths: 1, emails: 1, secrets: 0 });
  });
});
