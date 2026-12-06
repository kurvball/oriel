export const shareOf = (value: number) => (Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0);

export const percentOf = (value: number) => Math.round(shareOf(value) * 100);
