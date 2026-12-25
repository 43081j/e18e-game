import { playerRadius, type Player } from './player.ts';
import { boundaryDistance, hitDistance, type Ray } from './projectile.ts';
import { wallHit, type Wall } from './walls.ts';
import { colors } from './sprites/palette.ts';

export interface EnemyShot extends Ray {
  radius: number;
}

const speed = 76;

export function updateEnemyShots(
  shots: EnemyShot[],
  player: Player,
  seconds: number,
  walls: readonly Wall[],
) {
  const travel = speed * seconds;
  let hit: EnemyShot | undefined;
  let kept = 0;
  for (const shot of shots) {
    const { x, y, dx, dy, radius } = shot;
    const edge = boundaryDistance(x, y, dx, dy, radius);
    const wall = wallHit(walls, shot, dx * travel, dy * travel, radius);
    const distance = hitDistance(shot, player, playerRadius + radius);
    if (
      distance <= travel &&
      distance < edge &&
      (wall === Infinity || distance < wall * travel)
    ) {
      hit ??= shot;
      continue;
    }
    if (edge <= travel || wall !== Infinity) continue;
    shot.x += dx * travel;
    shot.y += dy * travel;
    shots[kept++] = shot;
  }
  shots.length = kept;
  return hit;
}

export function drawEnemyShots(
  ctx: CanvasRenderingContext2D,
  shots: readonly EnemyShot[],
) {
  for (const shot of shots) {
    const x = Math.round(shot.x);
    const y = Math.round(shot.y);
    const r = shot.radius;
    const tailX = Math.round(x - shot.dx * (r + 2));
    const tailY = Math.round(y - shot.dy * (r + 2));
    ctx.fillStyle = colors.a;
    ctx.fillRect(tailX - r + 1, tailY - r + 1, 2 * r - 1, 2 * r - 1);
    ctx.fillStyle = colors['0'];
    ctx.fillRect(x - r - 1, y - r, 2 * r + 3, 2 * r + 1);
    ctx.fillRect(x - r, y - r - 1, 2 * r + 1, 2 * r + 3);
    ctx.fillStyle = colors.b;
    ctx.fillRect(x - r, y - r + 1, 2 * r + 1, 2 * r - 1);
    ctx.fillRect(x - r + 1, y - r, 2 * r - 1, 2 * r + 1);
    const core = Math.floor(r / 2);
    ctx.fillStyle = colors.h;
    ctx.fillRect(x - core, y - core, 2 * core + 1, 2 * core + 1);
  }
}
