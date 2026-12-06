import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { CallView } from './CallView.tsx';
import * as stories from './CallView.stories.tsx';

describe('CallView', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('shows the request and the answer on its side, and marks what the other side lacks', () => {
    render(
      <CallView
        side="head"
        request="GET /orders/7"
        answer={{
          status: 201,
          contentType: 'application/json',
          body: { id: 7, total: '24.00' },
          who: 'a guest',
        }}
        against={{ status: 200, contentType: 'application/json', body: { id: 7 } }}
      />,
    );
    const view = screen.getByRole('region', { name: 'On the head' });
    expect(view.getAttribute('data-side')).toBe('head');
    expect(view.querySelector('[data-slot="call-view-request-text"]')?.textContent).toBe('GET /orders/7');
    expect(view.querySelector('[data-slot="call-view-meta"]')?.textContent).toBe(
      'Status 201 was 200 application/json as a guest',
    );
    const only = [...view.querySelectorAll('[data-slot="try-line"][data-only]')].map((each) =>
      each.textContent?.trimEnd(),
    );
    expect(only).toEqual(['Only on the head:   "total": "24.00"']);
  });

  it('writes a missing status, type or body as none, and marks only lines that moved', () => {
    render(
      <CallView
        side="base"
        answer={{ status: null, body: 'one\ntwo\nthree\n' }}
        against={{ status: 200, contentType: 'text/plain', body: 'one\nthree\n' }}
      />,
    );
    expect(document.querySelector('[data-slot="call-view-meta"]')?.textContent).toBe(
      'Status none was 200 was text/plain',
    );
    expect(document.querySelector('[data-slot="call-view-status"]')?.hasAttribute('data-ok')).toBe(false);
    const only = [...document.querySelectorAll('[data-slot="try-line"][data-only]')].map((each) =>
      each.textContent?.trimEnd(),
    );
    expect(only).toEqual(['Only on the base: two']);
  });

  it('says it hasn’t run, and shows why a call fails', () => {
    render(
      <CallView
        side="base"
        title="Sent to the base"
        answer={null}
        broke={{ step: 'send', says: 'connection refused' }}
        level={2}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Sent to the base' })).toBeTruthy();
    expect(screen.getByText('Not run yet.')).toBeTruthy();
    expect(screen.getByText('It didn’t run (send): connection refused')).toBeTruthy();
  });
});
