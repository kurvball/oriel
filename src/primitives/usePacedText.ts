import { useEffect, useRef, useState } from 'react';
import { PACE, revealed } from '../core/paced.ts';
import { useReducedMotion } from './useReducedMotion.ts';

export interface PacedOptions {
  pace?: number;
  paced?: boolean;
}

export function usePacedText(text: string, options: PacedOptions = {}): string {
  const { pace = PACE, paced = true } = options;
  const reduced = useReducedMotion();
  const still = reduced || !paced;
  const [shown, setShown] = useState(still ? text : '');
  const shownRef = useRef(shown);
  useEffect(() => {
    if (still) {
      shownRef.current = text;
      return undefined;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (time: number) => {
      const next = revealed(text, shownRef.current, time - last, pace);
      last = time;
      if (next !== shownRef.current) {
        shownRef.current = next;
        setShown(next);
      }
      if (next !== text) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, pace, still]);
  return still ? text : shown;
}
