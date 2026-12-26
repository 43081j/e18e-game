import { blastDuration, damageBlast, drawBlast, inBlast } from './blast.ts';
import { splitBundles } from './bundle.ts';
import type { Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { drawBomb, drawCooper } from './sprites/cooper.ts';
import { colors } from './sprites/palette.ts';
import type { Wave } from './waves.ts';

export interface Cooper {
  name: 'Cooper';
  phase: 'approach' | 'fuse' | 'blast';
  x: number;
  y: number;
  time: number;
  left: boolean;
}

const approach = 0.52;
const fuse = 0.95;
const fall = 0.25;
const radius = 72;
const damage = 6;

export function createCooper(): Cooper {
  return {
    name: 'Cooper',
    phase: 'approach',
    x: 0,
    y: 0,
    time: 0,
    left: false,
  };
}

function dropSite(wave: Wave) {
  let best = wave.enemies[0];
  let most = 0;
  for (const center of wave.enemies) {
    let count = 0;
    for (const enemy of wave.enemies) {
      if (inBlast(center, enemy, radius, wave.routes.walls)) count++;
    }
    if (count > most) {
      best = center;
      most = count;
    }
  }
  return best;
}

export function updateCooper(
  visitor: Cooper,
  wave: Wave,
  player: Player,
  seconds: number,
  kills: Enemy[],
) {
  if (visitor.phase === 'blast') {
    visitor.time += seconds;
    return visitor.time >= blastDuration;
  }
  if (wave.cleared) return true;
  if (visitor.phase === 'approach' && !visitor.time) {
    // The pickup can be collected between spawn groups.
    if (!wave.enemies.length) return false;
    const site = dropSite(wave);
    visitor.x = Math.round(site.x);
    visitor.y = Math.round(site.y);
    visitor.left = visitor.x > (floor.left + floor.right) / 2;
  }
  visitor.time += seconds;
  if (visitor.phase === 'approach' && visitor.time >= approach) {
    visitor.phase = 'fuse';
    visitor.time -= approach;
  }
  if (visitor.phase === 'fuse' && visitor.time >= fuse) {
    visitor.phase = 'blast';
    visitor.time -= fuse;
    // Weapon kills in this frame have already released their bundles.
    const before = kills.length;
    damageBlast(
      visitor,
      radius,
      { damage },
      wave.enemies,
      wave.routes.walls,
      kills,
    );
    splitBundles(wave.enemies, kills.slice(before), player, wave.routes.walls);
  }
  return false;
}

export function drawBombRun(ctx: CanvasRenderingContext2D, visitor: Cooper) {
  const { phase, time, left, x, y } = visitor;
  if (phase === 'blast') {
    drawBlast(ctx, x, y, radius, blastDuration - time, colors.H, colors.k);
    return;
  }
  if (phase === 'approach' && !time) return;
  const flying = phase === 'approach';
  const start = left ? 400 : -16;
  const birdX = flying
    ? start + ((x - start) * time) / approach
    : x + (left ? -1 : 1) * time * 460;
  const birdY = Math.max(17, y - 43);
  const clock = flying ? time : time + approach;
  const lift = Math.sin(clock * 22) * 2;
  const frame = Math.floor(clock * 16) % 4;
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
      x + Math.round(Math.cos(angle) * radius) - 1,
      y + Math.round(Math.sin(angle) * radius) - 1,
      2,
      2,
    );
  }
  ctx.fillStyle = '#10101988';
  ctx.fillRect(x - 8, y + 6, 16, 3);
  ctx.restore();
  drawCooper(
    ctx,
    birdX,
    birdY + lift - (flying ? 0 : time * 60),
    left,
    frame === 3 ? 1 : frame,
  );
  const t = Math.min(1, time / fall);
  const bounce = time > fall ? Math.max(0, 1 - (time - fall) / 0.2) : 0;
  const releaseY = birdY + 20 + Math.sin(approach * 22) * 2;
  const bombY = flying
    ? birdY + lift + 20
    : releaseY + (y - releaseY) * t * t - 5 * Math.sin(bounce * Math.PI);
  drawBomb(
    ctx,
    Math.round(flying ? birdX : x),
    Math.round(bombY),
    flying ? 1 : 1 - time / fuse,
  );
}
