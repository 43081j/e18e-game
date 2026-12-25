import { bundleHealth, createEnemy, type Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { wallHit, type Wall } from './walls.ts';

const spacing = 20;
const clearance = 8;

// Try opposite sides first, then rotate around cover and the player.
const angles = [2, -2, 0, 4, 1, -1, 3, -3];
const eighthTurn = Math.PI / 4;

function release(
  bundle: Enemy,
  count: number,
  enemies: Enemy[],
  player: Player,
  walls: readonly Wall[],
) {
  const away = Math.round(
    Math.atan2(bundle.y - player.y, bundle.x - player.x) / eighthTurn,
  );
  for (const distance of [spacing, spacing * 1.5, spacing * 2]) {
    for (const angle of angles) {
      const direction = (away + angle) * eighthTurn;
      const dx = Math.round(Math.cos(direction) * distance);
      const dy = Math.round(Math.sin(direction) * distance);
      const x = bundle.x + dx;
      const y = bundle.y + dy;
      if (
        x < floor.left + clearance ||
        x > floor.right - clearance ||
        y < floor.top + clearance ||
        y > floor.bottom - clearance ||
        Math.hypot(player.x - x, player.y - y) < spacing ||
        wallHit(walls, bundle, dx, dy, clearance) !== Infinity
      )
        continue;
      let occupied = false;
      for (const other of enemies) {
        if (
          other !== bundle &&
          Math.hypot(other.x - x, other.y - y) < 2 * clearance
        ) {
          occupied = true;
          break;
        }
      }
      if (occupied) continue;
      enemies.push(createEnemy(x, y));
      if (--count === 0) return;
    }
  }
  // In a tight corner the parent's position is still on the walkable floor.
  while (count-- > 0) enemies.push(createEnemy(bundle.x, bundle.y));
}

// Resolve after all hits so a single blast cannot also kill its own drops.
export function splitBundles(
  enemies: Enemy[],
  kills: readonly Enemy[],
  player: Player,
  walls: readonly Wall[],
) {
  for (const enemy of enemies) {
    if (enemy.kind === 'bundle') splitBundle(enemy, enemies, player, walls);
  }
  for (const enemy of kills) {
    if (enemy.kind === 'bundle') splitBundle(enemy, enemies, player, walls);
  }
}

export function splitBundle(
  enemy: Enemy,
  enemies: Enemy[],
  player: Player,
  walls: readonly Wall[],
) {
  if (!enemy.health)
    release(enemy, enemy.opened ? 2 : 4, enemies, player, walls);
  else if (!enemy.opened && enemy.health <= bundleHealth / 2) {
    enemy.opened = true;
    release(enemy, 2, enemies, player, walls);
  }
}
