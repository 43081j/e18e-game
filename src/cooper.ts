import {
  bombRadius,
  drawBombZone,
  drawDroppedBomb,
  updateBomb,
  type BombDrop,
} from './bomb.ts';
import { inBlast } from './blast.ts';
import type { Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { drawBomb, drawCooper } from './sprites/cooper.ts';
import type { Wave } from './waves.ts';

export interface Cooper extends BombDrop {
  name: 'Cooper';
  left: boolean;
}

const approach = 0.52;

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
      if (inBlast(center, enemy, bombRadius, wave.routes.walls)) count++;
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
  if (visitor.phase !== 'approach')
    return updateBomb(visitor, wave, player, seconds, kills);
  if (wave.cleared) return true;
  if (!visitor.time) {
    // The pickup can be collected between spawn groups.
    if (!wave.enemies.length) return false;
    const site = dropSite(wave);
    visitor.x = Math.round(site.x);
    visitor.y = Math.round(site.y);
    visitor.left = visitor.x > (floor.left + floor.right) / 2;
  }
  visitor.time += seconds;
  if (visitor.time < approach) return false;
  visitor.phase = 'fuse';
  visitor.time -= approach;
  return updateBomb(visitor, wave, player, 0, kills);
}

export function drawBombRun(ctx: CanvasRenderingContext2D, visitor: Cooper) {
  const { phase, time, left, x, y } = visitor;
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
  const releaseY = birdY + 20 + Math.sin(approach * 22) * 2;
  if (flying) drawBombZone(ctx, x, y, clock);
  else drawDroppedBomb(ctx, visitor, releaseY, clock);
  if (phase === 'blast') return;
  drawCooper(
    ctx,
    birdX,
    birdY + lift - (flying ? 0 : time * 60),
    left,
    frame === 3 ? 1 : frame,
  );
  if (flying)
    drawBomb(ctx, Math.round(birdX), Math.round(birdY + lift + 20), 1);
}
