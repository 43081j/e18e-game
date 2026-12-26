import { damageEnemy, type Enemy } from './enemy.ts';
import { wallHit, type Wall } from './walls.ts';
import { colors } from './sprites/palette.ts';
import { floor } from './room.ts';

export const blastDuration = 0.24;

type Point = { x: number; y: number };

export function inBlast(
  origin: Point,
  target: Point,
  radius: number,
  walls: readonly Wall[],
) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  return (
    dx * dx + dy * dy <= radius * radius &&
    wallHit(walls, origin, dx, dy, 0) === Infinity
  );
}

export function damageBlast(
  origin: Point,
  radius: number,
  attack: { damage: number; executeAt?: number },
  enemies: Enemy[],
  walls: readonly Wall[],
  kills: Enemy[],
) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (inBlast(origin, enemies[i], radius, walls))
      damageEnemy(enemies, i, attack, kills);
  }
}

// An expanding pixel ring and a few scattered fragments of the bundle.
export function drawBlast(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  remaining: number,
  fill = colors.o,
  fragments = colors.f,
) {
  const progress = 1 - remaining / blastDuration;
  const size = Math.round(radius * (1 - (1 - progress) ** 3));
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    floor.left,
    floor.top,
    floor.right - floor.left,
    floor.bottom - floor.top,
  );
  ctx.clip();
  ctx.globalAlpha = 1 - progress;
  ctx.fillStyle = fill;
  for (let i = -size; i <= size; i += 2) {
    const half = Math.round(Math.sqrt(size * size - i * i));
    ctx.fillRect(x - half, y + i, half * 2, 2);
  }
  ctx.fillStyle = colors.h;
  for (let i = 0; i < 96; i++) {
    const angle = (i * Math.PI) / 48;
    ctx.fillRect(
      x + Math.round(Math.cos(angle) * size) - 1,
      y + Math.round(Math.sin(angle) * size) - 1,
      2,
      2,
    );
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const dist = (i % 2 === 0 ? 0.65 : 1) * radius * progress;
    ctx.fillStyle = i % 2 === 0 ? fragments : colors.h;
    ctx.fillRect(
      x + Math.round(Math.cos(angle) * dist) - 2,
      y + Math.round(Math.sin(angle) * dist) - 2,
      4,
      4,
    );
  }
  ctx.restore();
}
