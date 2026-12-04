import { elapsedMs } from '../core/index.ts';
import { useNow } from './useNow.ts';

const timeOf = (value: string | number | undefined): number | undefined =>
  value === undefined ? undefined : typeof value === 'number' ? value : Date.parse(value);

export function useElapsed(from: string | number, to?: string | number, now?: number): number {
  const end = timeOf(to);
  const current = useNow(1000, end ?? now);
  return elapsedMs(from, end, current);
}
