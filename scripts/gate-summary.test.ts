import { describe, expect, it } from 'vitest';
import { gateSummary } from './gate-summary.ts';

describe('the gate summary', () => {
  it('shows the verdict, the summary, the details and the links', () => {
    const said = gateSummary(
      JSON.stringify({
        v: 1,
        ok: false,
        summary: '1 changed without saying so',
        details: 'Button: the default story moved by 2px.',
        links: [{ label: 'Stage', url: 'https://example.com/stage', kind: 'preview' }],
      }),
    );
    expect(said).toBe(
      '### Rehearse: not ok\n\n1 changed without saying so\n\nButton: the default story moved by 2px.\n\n- [Stage](https://example.com/stage)\n',
    );
  });

  it('says so when the comparison printed no answer', () => {
    expect(gateSummary('')).toContain('couldn’t answer');
  });
});
