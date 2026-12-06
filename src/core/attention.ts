export const ATTENTION_ORDER = ['needs', 'running', 'new', 'none'] as const;

export type Attention = (typeof ATTENTION_ORDER)[number];

export function mostAttention(list: readonly Attention[]): Attention {
  return ATTENTION_ORDER.find((attention) => list.includes(attention)) ?? 'none';
}
