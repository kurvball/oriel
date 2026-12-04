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
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(pin);
    const watch = (node: Element) => sizes?.observe(node);
    watch(element);
    for (const child of Array.from(element.children)) watch(child);
    const added =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver((changes) => {
            for (const change of changes)
              for (const node of Array.from(change.addedNodes)) if (node instanceof Element) watch(node);
            pin();
          });
    added?.observe(element, { childList: true });
    return () => {
      sizes?.disconnect();
      added?.disconnect();
    };
  }, [ref, pinned, controlled]);

  const jump = useCallback(() => {
    const element = ref.current;
    if (element) element.scrollTop = element.scrollHeight;
    send({ type: 'jump' });
  }, [ref]);

  return { following: pinned, jump };
}
