import type { Enemy } from './enemy.ts';
import type { EnemyShot } from './enemy-shots.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { keepClear, noWalls, type Wall } from './walls.ts';
import { drawSprite } from './sprites/draw.ts';
import { colors, damageFlash } from './sprites/palette.ts';
import { blobs } from './sprites/ai-slop.ts';

export const growthInterval = 5;
const warning = 0.6;
const attackInterval = 1.6;
const tolerance = 1e-9;
export const stages = [
  { radius: 6, speed: 32, count: 1 },
  { radius: 9, speed: 21, count: 3 },
  { radius: 12, speed: 11, count: 5 },
  { radius: 15, speed: 0, count: 12 },
];

export function createSlop() {
  return { stage: 0, age: 0, cooldown: attackInterval };
}

type Slop = ReturnType<typeof createSlop>;

export function growSlop(
  enemy: Enemy,
  slop: Slop,
  seconds: number,
  walls: readonly Wall[] = noWalls,
) {
  slop.age += seconds;
  while (
    slop.stage < stages.length - 1 &&
    slop.age + tolerance >= (slop.stage + 1) * growthInterval
  ) {
    slop.stage++;
    enemy.health += 2;
    enemy.maxHealth += 2;
    const r = stages[slop.stage].radius;
    enemy.radius = r;
    enemy.x = Math.max(floor.left + r, Math.min(floor.right - r, enemy.x));
    enemy.y = Math.max(floor.top + r, Math.min(floor.bottom - r, enemy.y));
    keepClear(enemy, walls, r);
  }
  return stages[slop.stage].speed;
}

export function fireSlop(
  enemy: Enemy,
  slop: Slop,
  player: Player,
  shots: EnemyShot[],
  seconds: number,
) {
  slop.cooldown -= seconds;
  if (slop.cooldown > tolerance) return;
  slop.cooldown += attackInterval;
  const { x, y } = enemy;
  const { count } = stages[slop.stage];
  const radial = slop.stage === stages.length - 1;
  const aim = Math.atan2(player.y - y, player.x - x);
  const step = radial ? (2 * Math.PI) / count : Math.PI / 10;
  for (let i = 0; i < count; i++) {
    const angle = aim + (radial ? i : i - (count - 1) / 2) * step;
    shots.push({
      x,
      y,
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      radius: 2 + slop.stage,
    });
  }
}

export function drawSlop(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  slop: Slop,
) {
  const { age, stage } = slop;
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y);
  const r = enemy.radius;
  const growing =
    stage < stages.length - 1 && (stage + 1) * growthInterval - age < warning;

  const bob = Math.round(Math.sin(age * 5));
  ctx.fillStyle = '#10101988';
  ctx.fillRect(x - r, y + r - 3, 2 * r, 4);
  const sprite = blobs[stage];
  if (growing) {
    const pulse = (1 + Math.cos(age * 6 * Math.PI)) / 2;
    const offset = 1 + Math.round(2 * pulse);
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.35 * pulse;
    for (const direction of [-1, 1]) {
      drawSprite(
        ctx,
        sprite,
        x - r + direction * offset,
        y - r + bob,
        colors.d,
      );
      drawSprite(
        ctx,
        sprite,
        x - r,
        y - r + bob + direction * offset,
        colors.d,
      );
    }
    ctx.restore();
  }
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  drawSprite(ctx, sprite, x - r, y - r + bob, tint);
  for (let i = 0; i <= stage; i++) {
    const angle = age * 1.5 + (i * 2 * Math.PI) / (stage + 1);
    const px = x + Math.round(Math.cos(angle) * (r + 3));
    const py = y + Math.round(Math.sin(angle) * (r + 3));
    const size = Math.sin(age * 9 + i * 2) > 0 ? 2 : 1;
    ctx.fillStyle = colors.l;
    ctx.fillRect(px - size, py, 2 * size + 1, 1);
    ctx.fillRect(px, py - size, 1, 2 * size + 1);
    ctx.fillStyle = colors.k;
    ctx.fillRect(px, py, 1, 1);
  }
}
