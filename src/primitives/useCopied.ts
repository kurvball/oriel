import { useCallback, useEffect, useRef, useState } from 'react';

export const COPIED_MS = 2000;

export function useCopied(copy: (text: string) => Promise<void>): {
  copied: boolean;
  copyText: (text: string) => void;
} {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const copyText = useCallback(
    (text: string) => {
      copy(text).then(
        () => {
          setCopied(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), COPIED_MS);
        },
        () => setCopied(false),
      );
    },
    [copy],
  );
  return { copied, copyText };
}
