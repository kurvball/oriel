export interface Player {
  playing: boolean;
  at: number;
  since: number;
  speed: number;
}

export const stopped = (length: number): Player => ({ playing: false, at: length, since: 0, speed: 4 });

export const positionOf = (player: Player, now: number, length: number): number =>
  Math.min(length, player.playing ? player.at + (now - player.since) * player.speed : player.at);

export function toggled(player: Player, now: number, length: number): Player {
  const at = positionOf(player, now, length);
  if (player.playing) return { ...player, playing: false, at };
  return { ...player, playing: true, at: at >= length ? 0 : at, since: now };
}

export const restarted = (player: Player, now: number): Player => ({
  ...player,
  playing: true,
  at: 0,
  since: now,
});

export function sped(player: Player, speed: number, now: number, length: number): Player {
  return { ...player, speed, at: positionOf(player, now, length), since: now };
}
