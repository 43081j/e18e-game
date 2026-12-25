import type { Enemy } from './enemy.ts';
import { colors } from './sprites/palette.ts';

export interface Link {
  ahead: Enemy;
  // Alternating x/y coordinates from this package to the one ahead.
  path: number[];
}

// Segments move head first. Advance by exactly the distance the predecessor
// travelled, so a stopped leader never causes the tail to pile up.
export function followLink(enemy: Enemy, { ahead, path }: Link) {
  const dx = ahead.x - path[path.length - 2];
  const dy = ahead.y - path[path.length - 1];
  let travel = Math.hypot(dx, dy);
  if (!travel) return;
  path.push(ahead.x, ahead.y);
  enemy.stride = (enemy.stride + travel) % 8;

  let i = 0;
  while (travel > 0 && i < path.length) {
    const x = path[i] - enemy.x;
    const y = path[i + 1] - enemy.y;
    const distance = Math.hypot(x, y);
    if (travel < distance) {
      enemy.x += (x * travel) / distance;
      enemy.y += (y * travel) / distance;
      break;
    }
    enemy.x = path[i];
    enemy.y = path[i + 1];
    travel -= distance;
    i += 2;
  }
  if (i) {
    path.copyWithin(0, i);
    path.length -= i;
  }
}

export function drawLinks(
  ctx: CanvasRenderingContext2D,
  enemies: readonly Enemy[],
) {
  for (const enemy of enemies) {
    if (!enemy.link) continue;
    const { path } = enemy.link;
    let x = enemy.x;
    let y = enemy.y;
    let next = 3;
    for (let i = 0; i < path.length; i += 2) {
      const dx = path[i] - x;
      const dy = path[i + 1] - y;
      const distance = Math.hypot(dx, dy);
      while (next < distance) {
        const px = Math.round(x + (dx * next) / distance);
        const py = Math.round(y + (dy * next) / distance);
        ctx.fillStyle = colors.g;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = colors.f;
        ctx.fillRect(px, py, 1, 1);
        next += 4;
      }
      next -= distance;
      x = path[i];
      y = path[i + 1];
    }
  }
}
