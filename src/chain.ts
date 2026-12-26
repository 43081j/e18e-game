import type { Enemy } from './enemy.ts';
import { wallHit, type Wall } from './walls.ts';

export const chainDuration = 0.16;

export function nextLink(
  enemies: Enemy[],
  chain: Enemy[],
  range: number,
  walls: readonly Wall[],
) {
  const from = chain[chain.length - 1];
  let nearest = -1;
  let closest = Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (enemy.invulnerable) continue;
    const dx = enemy.x - from.x;
    const dy = enemy.y - from.y;
    const distance = dx * dx + dy * dy;
    if (
      distance > range * range ||
      distance >= closest ||
      chain.includes(enemy)
    )
      continue;
    if (wallHit(walls, from, dx, dy, 0) !== Infinity) continue;
    closest = distance;
    nearest = i;
  }
  return nearest;
}

export function drawChain(
  ctx: CanvasRenderingContext2D,
  chain: Enemy[],
  color: string,
  remaining: number,
) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, (2 * remaining) / chainDuration);
  ctx.fillStyle = color;
  for (let i = 0; i < chain.length; i++) {
    const node = chain[i];
    const x = Math.round(node.x);
    const y = Math.round(node.y);
    ctx.fillRect(x - 2, y - 2, 5, 5);
    if (!i) continue;
    const dx = chain[i - 1].x - node.x;
    const dy = chain[i - 1].y - node.y;
    const steps = Math.ceil(Math.hypot(dx, dy) / 4);
    for (let j = 1; j < steps; j++) {
      ctx.fillRect(
        Math.round(node.x + (dx * j) / steps) - 1,
        Math.round(node.y + (dy * j) / steps) - 1,
        2,
        2,
      );
    }
  }
  ctx.restore();
}
