import { floor } from './room.ts';
import { drawBomb } from './sprites/cooper.ts';
import { blastDuration, damageBlast, drawBlast } from './blast.ts';
import { splitBundles } from './bundle.ts';
import type { Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { colors } from './sprites/palette.ts';
import type { Wave } from './waves.ts';

export const bombRadius = 72;
const damage = 6;
const fuse = 0.95;
const fall = 0.25;

export interface BombDrop {
  x: number;
  y: number;
  phase: 'approach' | 'fuse' | 'blast';
  time: number;
}

export function updateBomb(
  bomb: BombDrop,
  wave: Wave,
  player: Player,
  seconds: number,
  kills: Enemy[],
) {
  bomb.time += seconds;
  if (bomb.phase === 'blast') return bomb.time >= blastDuration;
  if (wave.cleared) return true;
  if (bomb.time < fuse) return false;
  bomb.phase = 'blast';
  bomb.time -= fuse;
  // Resolve only this blast's kills, since weapon hits already released their bundles.
  const before = kills.length;
  damageBlast(
    bomb,
    bombRadius,
    { damage },
    wave.enemies,
    wave.routes.walls,
    kills,
  );
  splitBundles(wave.enemies, kills.slice(before), player, wave.routes.walls);
  return false;
}

export function drawBombZone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  clock: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    floor.left,
    floor.top,
    floor.right - floor.left,
    floor.bottom - floor.top,
  );
  ctx.clip();
  ctx.fillStyle = colors.b;
  for (let i = 0; i < 64; i++) {
    const angle = (i * Math.PI) / 32 + clock * 0.35;
    ctx.fillRect(
      x + Math.round(Math.cos(angle) * bombRadius) - 1,
      y + Math.round(Math.sin(angle) * bombRadius) - 1,
      2,
      2,
    );
  }
  ctx.fillStyle = '#10101988';
  ctx.fillRect(x - 8, y + 6, 16, 3);
  ctx.restore();
}

export function drawDroppedBomb(
  ctx: CanvasRenderingContext2D,
  bomb: BombDrop,
  releaseY = bomb.y - 24,
  clock = bomb.time,
) {
  const { x, y, time } = bomb;
  if (bomb.phase === 'blast') {
    drawBlast(ctx, x, y, bombRadius, blastDuration - time, colors.H, colors.k);
    return;
  }
  drawBombZone(ctx, x, y, clock);
  const t = Math.min(1, time / fall);
  const bounce = time > fall ? Math.max(0, 1 - (time - fall) / 0.2) : 0;
  const bombY =
    releaseY + (y - releaseY) * t * t - 5 * Math.sin(bounce * Math.PI);
  drawBomb(ctx, x, Math.round(bombY), 1 - time / fuse);
}
