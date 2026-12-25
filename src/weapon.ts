import { catalogue, type Gun } from './loadout.ts';
import { wallHit, noWalls, type Wall } from './walls.ts';
import type { Enemy } from './enemy.ts';
import { walkingLift, type Player } from './player.ts';
import { floor } from './room.ts';
import { colors } from './sprites/palette.ts';
import { pistolPose } from './sprites/pistol.ts';
import type { Target } from './targeting.ts';

interface Shot {
  gun: Gun;
  active: boolean;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export function createWeapon() {
  return { gun: catalogue[0], cooldown: 0, shots: [] as Shot[] };
}

type Weapon = ReturnType<typeof createWeapon>;

function fire(shots: Shot[], player: Player, spec: Gun, target?: Target) {
  // Reuse slots after a hit or wall impact.
  let i = 0;
  while (i < shots.length && shots[i].active) i++;
  const shot = (shots[i] ??= {
    gun: spec,
    active: false,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
  });
  shot.gun = spec;
  shot.active = true;
  shot.dx = player.facing.x;
  shot.dy = player.facing.y;
  const gun = pistolPose(player.facing);
  shot.x = player.x + (shot.dx < 0 ? -gun.muzzleX - 1 : gun.muzzleX);
  shot.y = player.y + gun.muzzleY - walkingLift(player);
  if (target) {
    const dx = target.x - shot.x;
    const dy = target.y - shot.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      shot.dx = dx / distance;
      shot.dy = dy / distance;
    }
  }
  return shot;
}

// Sweep the shot along its unit direction, including hits at the muzzle.
function firstHit(shot: Shot, travel: number, enemies: Enemy[]) {
  const radius = 7 + 2; // Package body plus projectile radius.
  let first = -1;
  let closest = Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const x = enemies[i].x - shot.x;
    const y = enemies[i].y - shot.y;
    const along = x * shot.dx + y * shot.dy;
    if (along < -radius || along > travel + radius) continue;
    const across = x * shot.dy - y * shot.dx;
    if (Math.abs(across) > radius) continue;

    // The path enters and exits the circle this far either side of its centre.
    const halfChord = Math.sqrt(radius * radius - across * across);
    if (along + halfChord < 0) continue;
    const entry = Math.max(0, along - halfChord);
    if (entry <= travel && entry < closest) {
      closest = entry;
      first = i;
    }
  }
  return first;
}

export function updateWeapon(
  weapon: Weapon,
  player: Player,
  firing: boolean,
  seconds: number,
  target?: Target,
  enemies?: Enemy[],
  walls: readonly Wall[] = noWalls,
) {
  const interval = 1 / weapon.gun.rate;
  let fresh: Shot | undefined;
  if (weapon.cooldown > 0) weapon.cooldown -= seconds;
  if (firing && weapon.cooldown <= 0) {
    fresh = fire(weapon.shots, player, weapon.gun, target);
    if (
      wallHit(walls, player, fresh.x - player.x, fresh.y - player.y, 2) !==
      Infinity
    )
      fresh.active = false;
    weapon.cooldown = interval + weapon.cooldown;
  } else if (!firing) {
    weapon.cooldown = Math.max(0, weapon.cooldown);
  }

  for (const shot of weapon.shots) {
    if (!shot.active) continue;
    const elapsed = shot === fresh ? interval - weapon.cooldown : seconds;
    const travel = shot.gun.speed * elapsed;
    const impact = wallHit(walls, shot, shot.dx * travel, shot.dy * travel, 2);
    if (enemies) {
      const index = firstHit(shot, travel * Math.min(1, impact), enemies);
      if (index !== -1) {
        shot.active = false;
        const enemy = enemies[index];
        enemy.health = Math.max(0, enemy.health - shot.gun.damage);
        enemy.flash = 0.08;
        if (enemy.health === 0) enemies.splice(index, 1);
        continue;
      }
    }
    if (impact !== Infinity) {
      shot.active = false;
      continue;
    }
    shot.x += shot.dx * travel;
    shot.y += shot.dy * travel;
    shot.active =
      shot.x >= floor.left + 2 &&
      shot.x <= floor.right - 3 &&
      shot.y >= floor.top + 2 &&
      shot.y <= floor.bottom - 3;
  }
}

export function drawShots(ctx: CanvasRenderingContext2D, weapon: Weapon) {
  for (const shot of weapon.shots) {
    if (!shot.active) continue;
    const x = Math.round(shot.x);
    const y = Math.round(shot.y);
    ctx.fillStyle = '#6272a4';
    ctx.fillRect(
      x - Math.round(shot.dx * 4) - 1,
      y - Math.round(shot.dy * 4) - 1,
      3,
      3,
    );
    ctx.fillStyle = shot.gun.color;
    ctx.fillRect(x - 2, y - 1, 5, 3);
    ctx.fillRect(x - 1, y - 2, 3, 5);
    ctx.fillStyle = colors['h'];
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
}
