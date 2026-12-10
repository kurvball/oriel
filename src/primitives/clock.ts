export interface ClockZone {
  locale?: string;
  timeZone?: string;
}

type Format = 'time' | 'date' | 'year' | 'day';

const SHAPES: Record<Format, Intl.DateTimeFormatOptions> = {
  time: { hour: 'numeric', minute: '2-digit' },
  date: { weekday: 'long', month: 'long', day: 'numeric' },
  year: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
  day: { year: 'numeric', month: 'numeric', day: 'numeric' },
};

const formats = new Map<string, Intl.DateTimeFormat>();

function made(locale: string | undefined, shape: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const tries: [string | undefined, Intl.DateTimeFormatOptions][] = [
    [locale, shape],
    [undefined, shape],
  ];
  for (const [each, options] of tries) {
    try {
      return new Intl.DateTimeFormat(each, options);
    } catch {
      continue;
    }
  }
  return new Intl.DateTimeFormat(undefined, { ...shape, timeZone: undefined });
}

function formatOf(format: Format, { locale, timeZone }: ClockZone): Intl.DateTimeFormat {
  const shown = format === 'day' ? 'en-US' : locale;
  const key = `${format}|${shown ?? ''}|${timeZone ?? ''}`;
  const known = formats.get(key);
  if (known) return known;
  const fresh = made(shown, { ...SHAPES[format], timeZone });
  formats.set(key, fresh);
  return fresh;
}

const dateOf = (at: string | number): Date | undefined => {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

function dayOf(
  at: string | number,
  zone: ClockZone,
): { year: number; month: number; day: number } | undefined {
  const date = dateOf(at);
  if (!date) return undefined;
  const parts = formatOf('day', zone).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((each) => each.type === type)?.value);
  return { year: part('year'), month: part('month'), day: part('day') };
}

export const clockOf = (at: string, zone: ClockZone = {}): string => {
  const date = dateOf(at);
  return date ? formatOf('time', zone).format(date) : at;
};

export const dayKeyOf = (at: string | number, zone: ClockZone = {}): string | undefined => {
  const day = dayOf(at, zone);
  return day && `${day.year}-${day.month}-${day.day}`;
};

export const dayBeforeKeyOf = (now: number, zone: ClockZone = {}): string | undefined => {
  const day = dayOf(now, zone);
  if (!day) return undefined;
  const before = new Date(Date.UTC(day.year, day.month - 1, day.day - 1));
  return `${before.getUTCFullYear()}-${before.getUTCMonth() + 1}-${before.getUTCDate()}`;
};

export const dateLineOf = (at: string, now: number | undefined, zone: ClockZone = {}): string => {
  const date = dateOf(at);
  if (!date) return at;
  const year = dayOf(date.getTime(), zone)?.year;
  const thisYear = now === undefined || dayOf(now, zone)?.year === year;
  return formatOf(thisYear ? 'date' : 'year', zone).format(date);
};
