import { useSyncExternalStore } from 'react';

const listen = (change: () => void) => {
  globalThis.addEventListener('hashchange', change);
  return () => globalThis.removeEventListener('hashchange', change);
};

const read = () => globalThis.location?.hash.replace(/^#\/?/, '') ?? '';

export function useRoute(): string[] {
  const hash = useSyncExternalStore(listen, read, () => '');
  return hash.split('/').filter(Boolean).map(decodeURIComponent);
}

export const hrefOf = (...parts: string[]): string => `#/${parts.map(encodeURIComponent).join('/')}`;
