export const FOLLOW_SLACK = 48;

export interface FollowState {
  following: boolean;
  distance: number;
}

export type FollowInput =
  { type: 'scrolled'; distance: number } | { type: 'measured'; distance: number } | { type: 'jump' };

export const startFollowing = (): FollowState => ({ following: true, distance: 0 });

export function follow(state: FollowState, input: FollowInput, slack: number = FOLLOW_SLACK): FollowState {
  if (input.type === 'jump') return { following: true, distance: 0 };
  const distance = Math.max(0, input.distance);
  if (input.type === 'measured') return { ...state, distance };
  if (distance <= slack) return { following: true, distance };
  if (distance > state.distance) return { following: false, distance };
  return { ...state, distance };
}
