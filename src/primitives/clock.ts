const TIME = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const DATE = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const DATE_AND_YEAR = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

const dateOf = (at: string | number): Date | undefined => {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export const clockOf = (at: string): string => {
  const date = dateOf(at);
  return date ? TIME.format(date) : at;
};

export const dayKeyOf = (at: string | number): string | undefined => {
  const date = dateOf(at);
  return date && `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

export const dateLineOf = (at: string, now: number | undefined): string => {
  const date = dateOf(at);
  if (!date) return at;
  const thisYear = now === undefined || dateOf(now)?.getFullYear() === date.getFullYear();
  return (thisYear ? DATE : DATE_AND_YEAR).format(date);
};

export const dayBeforeKeyOf = (now: number): string | undefined => {
  const date = dateOf(now);
  return date && dayKeyOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1).getTime());
};
