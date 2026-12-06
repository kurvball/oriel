import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { HostProvider, type Speech, type TipProps } from '../../primitives/host.tsx';
import { ReadAloudButton } from './ReadAloudButton.tsx';
import * as stories from './ReadAloudButton.stories.tsx';

interface Fake extends Speech {
  said: string[];
  langs: (string | undefined)[];
  finish: (at?: number) => void;
  stops: ReturnType<typeof vi.fn>;
  voice: (on: boolean) => void;
}

function fake(on = true): Fake {
  let available = on;
  let change: (() => void) | undefined;
  const finishing: (() => void)[] = [];
  const said: string[] = [];
  const langs: (string | undefined)[] = [];
  const stops = vi.fn();
  return {
    said,
    langs,
    stops,
    subscribe: (next) => {
      change = next;
      return () => {
        change = undefined;
      };
    },
    available: () => available,
    speak: (text, { lang, done }) => {
      said.push(text);
      langs.push(lang);
      finishing.push(done);
      return () => stops(text);
    },
    finish: (at = -1) => finishing.at(at)?.(),
    voice: (next) => {
      available = next;
      change?.();
    },
  };
}

const within = (speech: Speech | null, children: ReactNode) => (
  <HostProvider host={{ speech }}>{children}</HostProvider>
);

const button = (name = 'Read aloud') => screen.getByRole('button', { name });

const pressed = (name?: string) => button(name).getAttribute('aria-pressed');

describe('ReadAloudButton', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('reads its text aloud when pressed, and stops when pressed again', () => {
    const speech = fake();
    render(within(speech, <ReadAloudButton text="The plan is ready." />));
    expect(pressed()).toBe('false');
    fireEvent.click(button());
    expect(speech.said).toEqual(['The plan is ready.']);
    expect(pressed()).toBe('true');
    expect(button().getAttribute('data-state')).toBe('reading');
    fireEvent.click(button());
    expect(speech.stops).toHaveBeenCalledWith('The plan is ready.');
    expect(pressed()).toBe('false');
  });

  it('lets go once the reading ends', () => {
    const speech = fake();
    render(within(speech, <ReadAloudButton text="The plan is ready." />));
    fireEvent.click(button());
    act(() => speech.finish());
    expect(pressed()).toBe('false');
    expect(speech.stops).not.toHaveBeenCalled();
  });

  it('reads one thing at a time, and an old reading’s end changes nothing', () => {
    const speech = fake();
    render(
      within(
        speech,
        <>
          <ReadAloudButton text="First." look="words" words={{ read: 'Read the first aloud' }} />
          <ReadAloudButton text="Second." look="words" words={{ read: 'Read the second aloud' }} />
        </>,
      ),
    );
    fireEvent.click(button('Read the first aloud'));
    fireEvent.click(button('Read the second aloud'));
    expect(speech.stops).toHaveBeenCalledWith('First.');
    expect(pressed('Read the first aloud')).toBe('false');
    expect(pressed('Read the second aloud')).toBe('true');
    expect(speech.said).toEqual(['First.', 'Second.']);
    act(() => speech.finish(0));
    expect(pressed('Read the second aloud')).toBe('true');
    fireEvent.click(button('Read the second aloud'));
    fireEvent.click(button('Read the second aloud'));
    act(() => speech.finish(1));
    expect(pressed('Read the second aloud')).toBe('true');
  });

  it('keeps each button its own across separate roots', () => {
    const speech = fake();
    render(within(speech, <ReadAloudButton text="First." words={{ read: 'Read the first aloud' }} />));
    render(within(speech, <ReadAloudButton text="Second." words={{ read: 'Read the second aloud' }} />));
    fireEvent.click(button('Read the first aloud'));
    expect(pressed('Read the first aloud')).toBe('true');
    expect(pressed('Read the second aloud')).toBe('false');
  });

  it('stops when its text, its language or the host’s speech changes, and when it goes', () => {
    const speech = fake();
    const { rerender, unmount } = render(within(speech, <ReadAloudButton text="The plan is ready." />));
    fireEvent.click(button());
    rerender(within(speech, <ReadAloudButton text="The plan has changed." />));
    expect(speech.stops).toHaveBeenLastCalledWith('The plan is ready.');
    expect(pressed()).toBe('false');
    fireEvent.click(button());
    rerender(within(speech, <ReadAloudButton text="The plan has changed." lang="fr" />));
    expect(speech.stops).toHaveBeenLastCalledWith('The plan has changed.');
    fireEvent.click(button());
    expect(speech.langs.at(-1)).toBe('fr');
    const other = fake();
    rerender(within(other, <ReadAloudButton text="The plan has changed." lang="fr" />));
    expect(speech.stops).toHaveBeenCalledTimes(3);
    expect(pressed()).toBe('false');
    fireEvent.click(button());
    unmount();
    expect(other.stops).toHaveBeenCalledWith('The plan has changed.');
  });

  it('keeps reading under StrictMode', () => {
    const speech = fake();
    render(<StrictMode>{within(speech, <ReadAloudButton text="The plan is ready." />)}</StrictMode>);
    fireEvent.click(button());
    expect(pressed()).toBe('true');
    expect(speech.stops).not.toHaveBeenCalled();
  });

  it('says why it can’t read without a voice, and does nothing', () => {
    render(within(null, <ReadAloudButton text="The plan is ready." />));
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(pressed()).toBe('false');
    expect(screen.getByText('No voice on this device to read it')).toBeTruthy();
    fireEvent.click(button());
    expect(pressed()).toBe('false');
  });

  it('uses the browser’s own voices without a host’s, and none are here', () => {
    render(<ReadAloudButton text="The plan is ready." />);
    expect(button().getAttribute('aria-disabled')).toBe('true');
  });

  it('becomes ready when a voice arrives, and can still stop once it goes', () => {
    const speech = fake(false);
    render(within(speech, <ReadAloudButton text="The plan is ready." />));
    expect(button().getAttribute('aria-disabled')).toBe('true');
    act(() => speech.voice(true));
    expect(button().getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(button());
    expect(speech.said).toEqual(['The plan is ready.']);
    act(() => speech.voice(false));
    expect(button().getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(button());
    expect(speech.stops).toHaveBeenCalledWith('The plan is ready.');
    expect(button().getAttribute('aria-disabled')).toBe('true');
  });

  it('says when there is nothing to read', () => {
    const speech = fake();
    render(within(speech, <ReadAloudButton text="   " />));
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('Nothing to read yet')).toBeTruthy();
    fireEvent.click(button());
    expect(speech.said).toEqual([]);
  });

  it('lets go when the voice fails to start, or ends before it returns', () => {
    const failing: Speech = {
      subscribe: () => () => undefined,
      available: () => true,
      speak: () => {
        throw new Error('No speech service');
      },
    };
    const { unmount } = render(within(failing, <ReadAloudButton text="The plan is ready." />));
    fireEvent.click(button());
    expect(pressed()).toBe('false');
    unmount();
    const stop = vi.fn();
    const instant: Speech = {
      subscribe: () => () => undefined,
      available: () => true,
      speak: (_text, { done }) => {
        done();
        return stop;
      },
    };
    render(within(instant, <ReadAloudButton text="The plan is ready." />));
    fireEvent.click(button());
    expect(pressed()).toBe('false');
    fireEvent.click(button());
    expect(stop).not.toHaveBeenCalled();
  });

  it('lets go even when the host’s stop fails', () => {
    const throwing: Speech = {
      subscribe: () => () => undefined,
      available: () => true,
      speak: () => () => {
        throw new Error('The bridge is gone');
      },
    };
    const { unmount } = render(within(throwing, <ReadAloudButton text="The plan is ready." />));
    fireEvent.click(button());
    fireEvent.click(button());
    expect(pressed()).toBe('false');
    fireEvent.click(button());
    expect(() => unmount()).not.toThrow();
  });

  it('passes the text’s language to the voice', () => {
    const speech = fake();
    render(within(speech, <ReadAloudButton text="Le plan est prêt." lang="fr-CA" />));
    fireEvent.click(button());
    expect(speech.langs).toEqual(['fr-CA']);
  });

  it('shows its words beside the mark, or names an icon alone', () => {
    const { container, rerender } = render(within(fake(), <ReadAloudButton text="Ready." look="words" />));
    expect(button().getAttribute('aria-label')).toBeNull();
    expect(container.querySelector('[data-slot="read-aloud-words"]')?.textContent).toBe('Read aloud');
    rerender(within(fake(), <ReadAloudButton text="Ready." />));
    expect(button().getAttribute('aria-label')).toBe('Read aloud');
    expect(container.querySelector('[data-slot="read-aloud-words"]')).toBeNull();
  });

  it('gives its reason to a host’s tip as a note', () => {
    const Tip = ({ children }: TipProps) => children;
    render(
      <HostProvider host={{ speech: null, Tip }}>
        <ReadAloudButton text="Ready." />
      </HostProvider>,
    );
    const described = button().getAttribute('aria-describedby');
    expect(described && document.getElementById(described)?.textContent).toBe(
      'No voice on this device to read it',
    );
  });

  it('shows the reading state it is given, and still reads on a press', () => {
    const speech = fake();
    render(within(speech, <ReadAloudButton text="Ready." reading />));
    expect(pressed()).toBe('true');
    fireEvent.click(button());
    expect(speech.said).toEqual(['Ready.']);
  });

  it('shows its reason beside its words', () => {
    render(within(null, <ReadAloudButton text="Ready." look="words" />));
    const reason = screen.getByText('No voice on this device to read it');
    expect(reason.getAttribute('data-slot')).toBe('read-aloud-reason');
    expect(button().getAttribute('aria-describedby')).toBe(reason.id);
  });

  it('keeps focus on the button while its reason comes and goes', () => {
    const Tip = ({ children }: TipProps) => children;
    const cases = [
      { look: 'icon', Tip: null },
      { look: 'words', Tip: null },
      { look: 'icon', Tip },
    ] as const;
    for (const each of cases) {
      const speech = fake();
      const { unmount } = render(
        <HostProvider host={{ speech, Tip: each.Tip }}>
          <ReadAloudButton text="Ready." look={each.look} />
        </HostProvider>,
      );
      const first = button();
      first.focus();
      fireEvent.click(first);
      act(() => speech.voice(false));
      fireEvent.click(button());
      expect(button().getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(first);
      act(() => speech.voice(true));
      expect(button().getAttribute('aria-disabled')).toBeNull();
      expect(document.activeElement).toBe(first);
      unmount();
    }
  });

  it('draws no voice on the server, and finds one once it hydrates', async () => {
    const element = within(fake(), <ReadAloudButton text="Ready." />);
    const container = document.createElement('div');
    container.innerHTML = renderToString(element);
    document.body.append(container);
    expect(container.querySelector('button')?.getAttribute('aria-disabled')).toBe('true');
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, element);
    });
    expect(container.querySelector('button')?.getAttribute('aria-disabled')).toBeNull();
    act(() => root?.unmount());
    container.remove();
  });

  it('takes its words from the app', () => {
    render(
      within(
        null,
        <ReadAloudButton
          text="Ready."
          words={{ read: 'Listen', noVoice: 'This device has no voice', nothing: 'Empty' }}
        />,
      ),
    );
    expect(button('Listen')).toBeTruthy();
    expect(screen.getByText('This device has no voice')).toBeTruthy();
  });
});
