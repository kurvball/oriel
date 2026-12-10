import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HostProvider } from '../../primitives/host.tsx';
import { ANSWERED, ASKED, NOW, turn } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Turn } from './Turn.tsx';
import * as stories from './Turn.stories.tsx';

describe('Turn', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is an article named by its speaker, with its steps folded and its text drawn', () => {
    render(<Turn turn={ANSWERED} now={NOW} markdown="full" paced={false} />);
    const article = screen.getByRole('article', { name: 'Claude' });
    expect(article.dataset.speaker).toBe('agent');
    expect(screen.getByRole('button', { name: 'Worked for 1m 3s · 6 steps' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'ts code' })).toBeTruthy();
  });

  it('says a stopped or failed turn in words', () => {
    const { rerender } = render(<Turn turn={{ ...ANSWERED, state: 'stopped' }} now={NOW} paced={false} />);
    expect(screen.getByText('Stopped before it finished.')).toBeTruthy();
    rerender(
      <Turn turn={{ ...ANSWERED, state: 'failed' }} now={NOW} paced={false} words={{ failed: 'Broke.' }} />,
    );
    expect(screen.getByText('Broke.')).toBeTruthy();
  });

  it('in the daybook, is named by its speaker and time, and copies or reads aloud its words once settled', async () => {
    const copy = vi.fn(() => Promise.resolve());
    const { container } = render(
      <HostProvider host={{ copy }}>
        <Turn turn={ANSWERED} look="daybook" now={NOW} paced={false} words={{ time: () => '11:58' }} />
      </HostProvider>,
    );
    const article = screen.getByRole('article', { name: 'Claude, at 11:58' });
    expect(article.getAttribute('data-look')).toBe('daybook');
    expect(container.querySelector('[data-slot="turn-time"]')?.getAttribute('dateTime')).toBe(
      ANSWERED.started,
    );
    expect(screen.getByRole('button', { name: 'Read aloud' })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(copy).toHaveBeenCalledWith(ANSWERED.text);
    expect(screen.getByRole('button', { name: 'Copy' }).getAttribute('data-state')).toBe('copied');
    expect(screen.getByRole('status').textContent).toBe('Copied');
  });

  it('says its time in the locale and time zone it is given, wherever it renders', () => {
    render(
      <Turn
        turn={turn('t', { text: 'Done.', started: '2026-01-15T12:00:00Z' })}
        look="daybook"
        paced={false}
        locale="en-US"
        timeZone="Asia/Tokyo"
      />,
    );
    expect(screen.getByRole('article', { name: /^Claude, at 9:00\sPM$/ })).toBeTruthy();
  });

  it('in the daybook, says once when a copy fails', async () => {
    const copy = vi.fn(() => Promise.reject(new Error('denied')));
    render(
      <HostProvider host={{ copy }}>
        <Turn turn={ANSWERED} look="daybook" paced={false} words={{ copyFailed: 'No copy.' }} />
      </HostProvider>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(screen.getByRole('button', { name: 'Copy' }).getAttribute('data-state')).toBe('failed');
    expect(screen.getByRole('status').textContent).toBe('No copy.');
    const heard = screen.getAllByText('No copy.').filter((each) => !each.closest('[aria-hidden="true"]'));
    expect(heard).toHaveLength(1);
  });

  it('in the daybook, quotes what the person answers, names a teammate beside the time, and has no actions while streaming', () => {
    const { container, rerender } = render(
      <Turn turn={ASKED} look="daybook" quote="The total" paced={false} words={{ time: () => '11:58' }} />,
    );
    expect(container.querySelector('[data-slot="turn-quote"]')?.textContent).toBe('In answer to: The total');
    rerender(
      <Turn
        turn={turn('t', { speaker: { kind: 'teammate', name: 'Ada' }, text: 'Checked.' })}
        look="daybook"
        paced={false}
        words={{ time: () => '11:58' }}
      />,
    );
    expect(container.querySelector('[data-slot="turn-by"]')?.textContent).toBe('Ada, at 11:58');
    rerender(
      <Turn
        turn={turn('s', { state: 'streaming', text: 'Half', ended: undefined })}
        look="daybook"
        paced={false}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
  });
});
