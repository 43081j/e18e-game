import { waypoint, type Routes } from './walls.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { damageFlash } from './sprites/palette.ts';
import { drawSprite } from './sprites/draw.ts';
import * as dependency from './sprites/dependency.ts';
import * as microdependency from './sprites/microdependency.ts';

const types = {
  dependency: { health: 3, speed: 36, radius: 7, sprites: dependency },
  microdependency: {
    health: 1,
    speed: 64,
    radius: 5,
    sprites: microdependency,
  },
};

const playerRadius = 8;
const contactTolerance = 1e-6;

export function createEnemy(
  x = floor.right - 24,
  y = floor.top + 24,
  kind: keyof typeof types = 'dependency',
) {
  return {
    x,
    y,
    stride: 0,
    kind,
    health: types[kind].health,
    radius: types[kind].radius,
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
  const stop = target === player ? playerRadius + enemy.radius : 0;
  const distance = Math.hypot(dx, dy);
  if (distance <= stop) return;

  const travel = Math.min(types[enemy.kind].speed * seconds, distance - stop);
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
      playerRadius + enemy.radius + contactTolerance
    )
      return enemy;
  }
  return undefined;
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y);
  const { legs, shell } = types[enemy.kind].sprites;
  const left = x - shell[0].length / 2;
  const step = Math.floor(enemy.stride / 4);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(
    x - enemy.radius,
    y + legs[step].length - 1,
    enemy.radius * 2,
    3,
  );
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  drawSprite(ctx, legs[step], left, y + 1, tint);
  drawSprite(ctx, shell, left, y - shell.length + 4 - step, tint);
}
