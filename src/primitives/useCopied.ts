import { useCallback, useEffect, useRef, useState } from 'react';

export const COPIED_MS = 2000;

export type CopyState = 'idle' | 'copied' | 'failed';

export function useCopied(copy: (text: string) => Promise<void>): {
  state: CopyState;
  copied: boolean;
  failed: boolean;
  copyText: (text: string) => void;
} {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const copyText = useCallback(
    (text: string) => {
      const settle = (next: 'copied' | 'failed') => {
        setState(next);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setState('idle'), COPIED_MS);
      };
      copy(text).then(
        () => settle('copied'),
        () => settle('failed'),
      );
    },
    [copy],
  );
  return { state, copied: state === 'copied', failed: state === 'failed', copyText };
}
