import { waypoint, type Routes } from './walls.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { damageFlash } from './sprites/palette.ts';
import { drawSprite } from './sprites/draw.ts';
import { legs, shell } from './sprites/package-bug.ts';

const speed = 36;
const contactDistance = 15;
const contactTolerance = 1e-6;

export function createEnemy(x = floor.right - 24, y = floor.top + 24) {
  return {
    x,
    y,
    stride: 0,
    health: 3,
    flash: 0,
  };
}

export type Enemy = ReturnType<typeof createEnemy>;

export function moveEnemy(
  enemy: Enemy,
  player: Player,
  seconds: number,
  routes?: Routes,
) {
  enemy.flash = Math.max(0, enemy.flash - seconds);
  const target = routes ? waypoint(routes, enemy, player) : player;
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const stop = target === player ? contactDistance : 0;
  const distance = Math.hypot(dx, dy);
  if (distance <= stop) return;

  const travel = Math.min(speed * seconds, distance - stop);
  if (travel === distance) {
    enemy.x = target.x;
    enemy.y = target.y;
  } else {
    enemy.x += (dx / distance) * travel;
    enemy.y += (dy / distance) * travel;
  }
  enemy.stride = (enemy.stride + travel) % 8;
}

export function findContact(enemies: Enemy[], player: Player) {
  for (const enemy of enemies) {
    // Allow for rounding when pursuit stops exactly at contact.
    if (
      Math.hypot(enemy.x - player.x, enemy.y - player.y) <=
      contactDistance + contactTolerance
    )
      return enemy;
  }
  return undefined;
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y);
  const step = Math.floor(enemy.stride / 4);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(x - 7, y + 4, 14, 3);
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  drawSprite(ctx, legs[step], x - 8, y + 1, tint);
  drawSprite(ctx, shell, x - 8, y - 9 - step, tint);
}
