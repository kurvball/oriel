import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function reduced(): boolean {
  const root = globalThis.document?.documentElement;
  if (root?.dataset.motion === 'reduced') return true;
  return globalThis.matchMedia?.(QUERY).matches ?? false;
}

function listen(change: () => void): () => void {
  const media = globalThis.matchMedia?.(QUERY);
  media?.addEventListener('change', change);
  const root = globalThis.document?.documentElement;
  const watcher = root && typeof MutationObserver !== 'undefined' ? new MutationObserver(change) : null;
  if (root) watcher?.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    media?.removeEventListener('change', change);
    watcher?.disconnect();
  };
}

export const useReducedMotion = (): boolean => useSyncExternalStore(listen, reduced, () => false);
