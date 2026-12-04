import { describe, expect, it } from 'vitest';
import { gateAnnotations, gateSummary } from './gate-summary.ts';

const answer = {
  v: 1,
  ok: false,
  summary: '1 changed without saying so',
  details: 'AskRow: the blocked story moved by 2px.',
  links: [{ title: 'The CI run', url: 'https://example.com/run', kind: 'ci' }],
  annotations: [
    {
      file: 'src/components/ask-row/AskRow.stories.tsx',
      line: 12,
      level: 'error',
      title: 'Changed, not announced',
      message: 'The blocked story moved: 2px.\nAnnounce it, or fix it.',
    },
  ],
  tool: { name: 'rehearse', version: '1.7.0' },
};

describe('the gate summary', () => {
  it('shows the verdict, the tool, the summary, the details and the links by their titles', () => {
    expect(gateSummary(JSON.stringify(answer), 1)).toBe(
      '### Rehearse: not ok (rehearse 1.7.0)\n\n1 changed without saying so\n\nAskRow: the blocked story moved by 2px.\n\n- [The CI run](https://example.com/run)\n',
    );
  });

  it('says it couldn’t answer when the comparison errs, or printed nothing a summary can read', () => {
    expect(gateSummary(JSON.stringify({ ...answer, summary: 'The base did not come up' }), 2)).toContain(
      '### Rehearse couldn’t answer\n\nThe base did not come up',
    );
    expect(gateSummary('')).toContain('couldn’t answer');
    expect(gateSummary('null')).toContain('couldn’t answer');
  });

  it('places each annotation on its line, as a workflow command', () => {
    expect(gateAnnotations(JSON.stringify(answer))).toBe(
      '::error file=src/components/ask-row/AskRow.stories.tsx,line=12,title=Changed%2C not announced::The blocked story moved: 2px.%0AAnnounce it, or fix it.\n',
    );
  });
});
