import { splitBundle } from './bundle.ts';
import { damageEnemy, type Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { drawLogo, drawThrow } from './sprites/rich-harris.ts';
import { wallHit, type Wall } from './walls.ts';
import type { Wave } from './waves.ts';

type Point = { x: number; y: number };
export interface Rich extends Point {
  name: 'Rich Harris';
  phase: 'throw' | 'flight';
  time: number;
  left: boolean;
  origin: Point;
  dx: number;
  dy: number;
  cooldowns: Map<Enemy, number>;
}

const radius = 7;
const duration = 6;
const throwTime = 0.45;
const followThrough = 0.32;
const hitInterval = 0.35;

export function createRich(position: Point, walls: readonly Wall[]): Rich {
  let left = position.x > (floor.left + floor.right) / 2;
  if (wallHit(walls, position, left ? 24 : -24, 0, 8) !== Infinity)
    left = !left;
  return {
    name: 'Rich Harris',
    phase: 'throw',
    time: 0,
    left,
    origin: { x: position.x + (left ? 24 : -24), y: position.y },
    ...position,
    dx: 0,
    dy: 0,
    cooldowns: new Map(),
  };
}

function launch(logo: Rich, wave: Wave) {
  // Prefer a clear first shot, then let the ricochets take over.
  let nearest = Infinity;
  let angle = logo.left ? Math.PI - 0.6 : 0.6;
  for (const enemy of wave.enemies) {
    if (enemy.invulnerable) continue;
    const dx = enemy.x - logo.x;
    const dy = enemy.y - logo.y;
    const distance = Math.hypot(dx, dy);
    if (
      !distance ||
      distance >= nearest ||
      wallHit(wave.routes.walls, logo, dx, dy, radius) !== Infinity
    )
      continue;
    nearest = distance;
    angle = Math.atan2(dy, dx);
  }
  logo.dx = Math.cos(angle);
  logo.dy = Math.sin(angle);
  logo.phase = 'flight';
  logo.time = 0;
}

function bounce(logo: Rich, walls: readonly Wall[], distance: number) {
  const dx = logo.dx * distance;
  const dy = logo.dy * distance;
  const x = logo.x + dx;
  const y = logo.y + dy;
  if (
    x < floor.left + radius ||
    x > floor.right - radius ||
    wallHit(walls, logo, dx, 0, radius) !== Infinity
  )
    logo.dx *= -1;
  logo.x += logo.dx * distance;
  if (
    y < floor.top + radius ||
    y > floor.bottom - radius ||
    wallHit(walls, logo, 0, dy, radius) !== Infinity
  )
    logo.dy *= -1;
  logo.y += logo.dy * distance;
}

function strike(logo: Rich, wave: Wave, player: Player, kills: Enemy[]) {
  const { enemies } = wave;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if ((logo.cooldowns.get(enemy) ?? 0) > logo.time) continue;
    if (Math.hypot(logo.x - enemy.x, logo.y - enemy.y) > radius + enemy.radius)
      continue;
    logo.cooldowns.set(enemy, logo.time + hitInterval);
    damageEnemy(enemies, i, { damage: 2 }, kills);
    if (enemy.kind === 'bundle')
      splitBundle(enemy, enemies, player, wave.routes.walls);
  }
}

export function updateRich(
  logo: Rich,
  wave: Wave,
  player: Player,
  seconds: number,
  kills: Enemy[],
) {
  if (wave.cleared) return true;
  logo.time += seconds;
  if (logo.phase === 'throw') {
    if (logo.time >= throwTime) launch(logo, wave);
    return false;
  }
  const distance = (195 + (145 * logo.time) / duration) * seconds;
  // Bound each step so fast throws cannot skip a small enemy or a wall.
  const steps = Math.ceil(distance / 3);
  for (let i = 0; i < steps; i++) {
    bounce(logo, wave.routes.walls, distance / steps);
    strike(logo, wave, player, kills);
  }
  return wave.cleared || logo.time >= duration;
}

export function drawRich(ctx: CanvasRenderingContext2D, logo: Rich) {
  const released = logo.phase === 'flight';
  if (!released || logo.time < followThrough) {
    drawThrow(
      ctx,
      logo.origin.x,
      logo.origin.y,
      logo.left,
      logo.time,
      released,
    );
  }
  if (released) drawLogo(ctx, logo.x, logo.y, logo.time);
}
