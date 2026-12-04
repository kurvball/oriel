import { act, render, renderHook, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostProvider, isAway, safeHref, sameOrigin, useHost } from './host.tsx';
import { useElapsed } from './useElapsed.ts';
import { useFollow } from './useFollow.ts';
import { useMountedText } from './useMountedText.ts';
import { useNow } from './useNow.ts';
import { usePacedText } from './usePacedText.ts';
import { useSelection } from './useSelection.ts';
import { useStream, type Subscribe } from './useStream.ts';

const START = Date.parse('2026-01-15T12:00:00Z');

describe('useNow and useElapsed', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
  });
  afterEach(() => vi.useRealTimers());

  it('ticks, unless the time is fixed', () => {
    const { result } = renderHook(() => useNow(1000));
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current).toBe(START + 3000);
    const fixed = renderHook(() => useNow(1000, 42));
    act(() => vi.advanceTimersByTime(3000));
    expect(fixed.result.current).toBe(42);
  });

  it('counts from a start to an end, or to now', () => {
    const running = renderHook(() => useElapsed('2026-01-15T11:59:50Z'));
    act(() => vi.advanceTimersByTime(2000));
    expect(running.result.current).toBe(12_000);
    expect(renderHook(() => useElapsed('2026-01-15T11:59:00Z', '2026-01-15T11:59:30Z')).result.current).toBe(
      30_000,
    );
    expect(renderHook(() => useElapsed(0, undefined, 5000)).result.current).toBe(5000);
  });
});

describe('usePacedText', () => {
  let frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });
  afterEach(() => vi.unstubAllGlobals());

  const step = (time: number) =>
    act(() => {
      const due = frames;
      frames = [];
      for (const frame of due) frame(time);
    });

  it('reveals the text a few words at a time, then all of it', () => {
    const { result, rerender } = renderHook(({ text }) => usePacedText(text, { pace: 60 }), {
      initialProps: { text: 'One two three four five six seven' },
    });
    expect(result.current).toBe('');
    step(performance.now() + 50);
    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.length).toBeLessThan(33);
    for (let i = 1; i < 40; i += 1) step(performance.now() + 50 + i * 50);
    expect(result.current).toBe('One two three four five six seven');
    rerender({ text: 'Replaced' });
    for (let i = 1; i < 40; i += 1) step(performance.now() + 5000 + i * 50);
    expect(result.current).toBe('Replaced');
  });

  it('shows the text at once when pacing is off', () => {
    expect(renderHook(() => usePacedText('All of it', { paced: false })).result.current).toBe('All of it');
  });
});

describe('useStream', () => {
  it('folds what a subscription pushes, and keeps the latest value without a reducer', () => {
    let push: (value: number) => void = () => {};
    const subscribe: Subscribe<number> = (next) => {
      push = next;
      return () => {};
    };
    const fold = (sum: number, value: number) => sum + value;
    const summed = renderHook(() => useStream(subscribe, fold, 0));
    act(() => {
      push(2);
      push(3);
    });
    expect(summed.result.current).toBe(5);
    const inline = renderHook(() => useStream(subscribe, (sum: number, value: number) => sum + value, 0));
    act(() => push(4));
    inline.rerender();
    act(() => push(1));
    expect(inline.result.current).toBe(5);
    const latest = renderHook(() => useStream(subscribe));
    expect(latest.result.current).toBeUndefined();
    act(() => push(7));
    expect(latest.result.current).toBe(7);
  });
});

describe('useFollow', () => {
  function Scroller({ onFollow }: { onFollow: (following: boolean, jump: () => void) => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const { following, jump } = useFollow(ref);
    onFollow(following, jump);
    return <div ref={ref} data-testid="scroller" />;
  }

  it('stops following when the person scrolls up, and jumps back', () => {
    let state = { following: true, jump: () => {} };
    const { getByTestId } = render(
      <Scroller onFollow={(following, jump) => (state = { following, jump })} />,
    );
    const element = getByTestId('scroller');
    Object.defineProperty(element, 'scrollHeight', { value: 1000, configurable: true });
    Object.defineProperty(element, 'clientHeight', { value: 200, configurable: true });
    act(() => {
      element.scrollTop = 200;
      element.dispatchEvent(new Event('scroll'));
    });
    expect(state.following).toBe(false);
    act(() => state.jump());
    expect(state.following).toBe(true);
    expect(element.scrollTop).toBe(1000);
  });

  it('takes a controlled value', () => {
    function Held() {
      const ref = useRef<HTMLDivElement>(null);
      return <span>{String(useFollow(ref, false).following)}</span>;
    }
    expect(render(<Held />).container.textContent).toBe('false');
  });
});

describe('useSelection and useMountedText', () => {
  it('reads a selection inside the element only', () => {
    let said: string | undefined;
    function Words() {
      const ref = useRef<HTMLParagraphElement>(null);
      said = useSelection(ref).selected?.text;
      return <p ref={ref}>Ask about these words</p>;
    }
    const { container } = render(
      <>
        <Words />
        <p>Elsewhere</p>
      </>,
    );
    const inside = container.querySelector('p')!.firstChild!;
    const range = document.createRange();
    range.setStart(inside, 10);
    range.setEnd(inside, 21);
    range.getBoundingClientRect = () => ({ top: 1, left: 2, width: 3, height: 4 }) as DOMRect;
    act(() => {
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    expect(said).toBe('these words');
  });

  it('mounts empty, then fills', async () => {
    const seen: string[] = [];
    renderHook(() => seen.push(useMountedText('Saved')));
    expect(seen[0]).toBe('');
    await waitFor(() => expect(seen.at(-1)).toBe('Saved'));
  });
});

describe('the host', () => {
  it('lets only safe links and same-origin images through', () => {
    expect(['https://example.com', 'mailto:a@b.c', '/docs', '#top', 'notes.md'].map(safeHref)).toEqual([
      'https://example.com/',
      'mailto:a@b.c',
      '/docs',
      '#top',
      'notes.md',
    ]);
    expect(
      ['javascript:alert(1)', ' JavaScript:x', 'data:text/html,x', 'file:///etc/passwd', ''].map(safeHref),
    ).toEqual([null, null, null, null, null]);
    expect(
      [
        '/figure.svg',
        'figure.png',
        'https://evil.test/x.png',
        '//evil.test/x',
        'data:image/png;base64,x',
      ].map(sameOrigin),
    ).toEqual([true, true, false, false, false]);
  });

  it('merges what an app gives over the web defaults, provider inside provider', () => {
    const openLink = vi.fn();
    const { result } = renderHook(() => useHost(), {
      wrapper: ({ children }) => (
        <HostProvider host={{ openLink }}>
          <HostProvider host={{ portal: null }}>{children}</HostProvider>
        </HostProvider>
      ),
    });
    expect(result.current.openLink).toBe(openLink);
    expect(result.current.Button).toBe('button');
  });
});

describe('hostile links and images', () => {
  it('refuses schemes hidden by controls, and makes a far link absolute', () => {
    expect(
      ['java\tscript:alert(1)', '\u0001javascript:alert(1)', 'jav\nascript:alert(1)'].map(safeHref),
    ).toEqual([null, null, null]);
    expect(['//evil.com/x', '\\\\evil.com\\share', '/\\evil.com/x'].map(safeHref)).toEqual([
      'https://evil.com/x',
      'https://evil.com/share',
      'https://evil.com/x',
    ]);
    expect([
      isAway('https://evil.com/x'),
      isAway('notes.md'),
      isAway('#top'),
      isAway('mailto:a@b.c'),
    ]).toEqual([true, false, false, false]);
  });

  it('keeps an image on the app’s own origin only', () => {
    expect(
      ['/\\evil.com/x.png', '\\\\evil.com/x.png', ' /figures/a.svg ', 'https:evil.com/x.png'].map(sameOrigin),
    ).toEqual([false, false, true, false]);
  });
});

describe('useStream with an inline reducer', () => {
  it('keeps its state when the reducer changes from one render to the next', () => {
    let push: (value: number) => void = () => {};
    const subscribe: Subscribe<number> = (next) => {
      push = next;
      return () => {};
    };
    const { result, rerender } = renderHook(() =>
      useStream(subscribe, (sum: number, value: number) => sum + value, 0),
    );
    act(() => push(4));
    rerender();
    act(() => push(1));
    expect(result.current).toBe(5);
  });
});
