import { useCallback, useEffect, useReducer, type RefObject } from 'react';
import { follow, startFollowing, type FollowInput, type FollowState } from '../core/follow.ts';

export interface Follow {
  following: boolean;
  jump: () => void;
}

const distanceOf = (element: HTMLElement): number =>
  element.scrollHeight - element.scrollTop - element.clientHeight;

export function useFollow(ref: RefObject<HTMLElement | null>, following?: boolean): Follow {
  const [state, send] = useReducer(
    (current: FollowState, input: FollowInput) => follow(current, input),
    undefined,
    startFollowing,
  );
  const controlled = following !== undefined;
  const pinned = controlled ? following : state.following;

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const scrolled = () => send({ type: 'scrolled', distance: distanceOf(element) });
    element.addEventListener('scroll', scrolled, { passive: true });
    return () => element.removeEventListener('scroll', scrolled);
  }, [ref]);

  useEffect(() => {
    const element = ref.current;
    if (!element || !pinned || controlled) return undefined;
    const pin = () => {
      element.scrollTop = element.scrollHeight;
      send({ type: 'measured', distance: distanceOf(element) });
    };
    pin();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(pin);
    observer.observe(element);
    for (const child of Array.from(element.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [ref, pinned, controlled]);

  const jump = useCallback(() => {
    const element = ref.current;
    if (element) element.scrollTop = element.scrollHeight;
    send({ type: 'jump' });
  }, [ref]);

  return { following: pinned, jump };
}
