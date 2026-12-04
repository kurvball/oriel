export const PACE = 90;
export const CATCH_UP_MS = 600;

const commonPrefix = (a: string, b: string): number => {
  const end = Math.min(a.length, b.length);
  let at = 0;
  while (at < end && a[at] === b[at]) at += 1;
  return at;
};

export function revealed(target: string, shown: string, ms: number, pace: number = PACE): string {
  const kept = target.startsWith(shown) ? shown.length : commonPrefix(target, shown);
  const backlog = target.length - kept;
  if (backlog <= 0) return target.slice(0, kept);
  const budget = Math.max(1, Math.ceil(Math.max((pace * ms) / 1000, (backlog * ms) / CATCH_UP_MS)));
  let end = Math.min(target.length, kept + budget);
  while (end < target.length && !/\s/.test(target[end]!)) end += 1;
  return target.slice(0, end);
}
