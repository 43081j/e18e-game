import { wallHit, noWalls, type Wall } from './walls.ts';
import type { Player } from './player.ts';

export interface Target {
  x: number;
  y: number;
  health?: number;
  invulnerable?: boolean;
  radius?: number;
}

export function selectTarget(
  player: Player,
  targets: readonly Target[],
  walls: readonly Wall[] = noWalls,
  preferLowHealth = false,
) {
  const { facing } = player;
  let selected: Target | undefined;
  let bestHealth = Infinity;
  let bestDistanceSquared = Infinity;

  for (const target of targets) {
    if (target.invulnerable) continue;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const forward = dx * facing.x + dy * facing.y;
    const sideways = dy * facing.x - dx * facing.y;
    // At either 45° boundary, lateral and forward distances are equal.
    if (forward <= 0 || Math.abs(sideways) > forward) continue;

    const health = preferLowHealth ? (target.health ?? Infinity) : 0;
    const distanceSquared = dx * dx + dy * dy;
    if (
      health > bestHealth ||
      (health === bestHealth && distanceSquared >= bestDistanceSquared)
    )
      continue;
    if (wallHit(walls, player, dx, dy, 2) !== Infinity) continue;
    selected = target;
    bestHealth = health;
    bestDistanceSquared = distanceSquared;
  }
  return selected;
}
