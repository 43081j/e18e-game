import { wallHit, noWalls, type Wall } from './walls.ts';
import type { Player } from './player.ts';

export interface Target {
  x: number;
  y: number;
}

export function nearestTarget(
  player: Player,
  targets: readonly Target[],
  walls: readonly Wall[] = noWalls,
) {
  const { facing } = player;
  let nearest: Target | undefined;
  let bestDistanceSquared = Infinity;

  for (const target of targets) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const forward = dx * facing.x + dy * facing.y;
    const sideways = dy * facing.x - dx * facing.y;
    // At either 45° boundary, lateral and forward distances are equal.
    if (forward <= 0 || Math.abs(sideways) > forward) continue;

    const distanceSquared = dx * dx + dy * dy;
    if (
      distanceSquared < bestDistanceSquared &&
      wallHit(walls, player, dx, dy, 2) === Infinity
    ) {
      nearest = target;
      bestDistanceSquared = distanceSquared;
    }
  }
  return nearest;
}
