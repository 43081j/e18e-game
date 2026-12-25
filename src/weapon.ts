import { catalogue, type Gun, type ProjectileGun } from './loadout.ts';
import { wallHit, noWalls, type Wall } from './walls.ts';
import type { Enemy } from './enemy.ts';
import { moveTo, walkingLift, type Player } from './player.ts';
import { floor } from './room.ts';
import { colors } from './sprites/palette.ts';
import { weaponPose } from './sprites/weapon.ts';
import type { Target } from './targeting.ts';

const enemyRadius = 7;
const shotRadius = 2;
const heatUpSeconds = 1.9;
const coolDownSeconds = 2;
const timingTolerance = 1e-9;

interface Ray {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

interface Shot extends Ray {
  gun: ProjectileGun;
  active: boolean;
  fresh: boolean;
}

interface Beam extends Ray {
  length: number;
}

export function createWeapon() {
  const beam: Beam = { x: 0, y: 0, dx: 0, dy: 0, length: 0 };
  return {
    gun: catalogue[0],
    cooldown: 0,
    shots: [] as Shot[],
    beam,
    heat: 0,
    overheated: false,
  };
}

type Weapon = ReturnType<typeof createWeapon>;

// Heat is a fraction of capacity. The holstered laser cools even while
// another weapon is firing.
function updateHeat(weapon: Weapon, firing: boolean, seconds: number) {
  if (firing && !weapon.overheated) {
    weapon.heat += seconds / heatUpSeconds;
    if (weapon.heat >= 1 - timingTolerance) {
      weapon.heat = 1;
      weapon.overheated = true;
    }
  } else if (weapon.heat > 0) {
    weapon.heat -= seconds / coolDownSeconds;
    if (weapon.heat <= timingTolerance) {
      weapon.heat = 0;
      weapon.overheated = false;
    }
  }
}

function acquireShot(shots: Shot[], spec: ProjectileGun) {
  // Reuse slots after a hit or wall impact.
  let i = 0;
  while (i < shots.length && shots[i].active) i++;
  const shot = (shots[i] ??= {
    gun: spec,
    active: false,
    fresh: false,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
  });
  shot.gun = spec;
  shot.active = true;
  shot.fresh = true;
  return shot;
}

function aim(shot: Ray, player: Player, spec: Gun, target?: Target) {
  shot.dx = player.facing.x;
  shot.dy = player.facing.y;
  const gun = weaponPose(spec.sprites, player.facing);
  shot.x = player.x + (shot.dx < 0 ? -gun.muzzleX - 1 : gun.muzzleX);
  shot.y = player.y + gun.muzzleY - walkingLift(player);
  if (target) {
    const dx = target.x - shot.x;
    const dy = target.y - shot.y;
    const distance = Math.hypot(dx, dy);
    // Keep firing forward when a long barrel already overlaps the target.
    const longBarrel =
      spec.speed === 'instant' || spec.scatter || spec.executeAt;
    if (distance > (longBarrel ? enemyRadius : 0)) {
      shot.dx = dx / distance;
      shot.dy = dy / distance;
    }
  }
}

function fire(
  shots: Shot[],
  player: Player,
  gun: ProjectileGun,
  target: Target | undefined,
  walls: readonly Wall[],
) {
  const first = acquireShot(shots, gun);
  aim(first, player, gun, target);
  const { x, y, dx, dy } = first;
  const scatter = gun.scatter;
  if (
    wallHit(walls, player, x - player.x, y - player.y, shotRadius) !== Infinity
  ) {
    first.active = false;
  } else if (scatter) {
    const angleStep =
      (scatter.spreadDegrees * Math.PI) / (180 * (scatter.pellets - 1));
    for (let i = 0; i < scatter.pellets; i++) {
      const pellet = i === 0 ? first : acquireShot(shots, gun);
      const angle = (i - (scatter.pellets - 1) / 2) * angleStep;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      pellet.x = x;
      pellet.y = y;
      pellet.dx = dx * cos - dy * sin;
      pellet.dy = dx * sin + dy * cos;
    }
  }
  if (scatter) {
    moveTo(
      player,
      player.x - dx * scatter.recoil,
      player.y - dy * scatter.recoil,
      walls,
    );
  }
}

// Distance along the ray to the first point inside the enemy hitbox.
function hitDistance(ray: Ray, enemy: Enemy, radius: number) {
  const x = enemy.x - ray.x;
  const y = enemy.y - ray.y;
  const across = x * ray.dy - y * ray.dx;
  if (Math.abs(across) > radius) return Infinity;
  const along = x * ray.dx + y * ray.dy;
  const halfChord = Math.sqrt(radius * radius - across * across);
  return along + halfChord < 0 ? Infinity : Math.max(0, along - halfChord);
}

function firstHit(shot: Shot, travel: number, enemies: Enemy[]) {
  let first = -1;
  let closest = Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const entry = hitDistance(shot, enemies[i], enemyRadius + shotRadius);
    if (entry <= travel && entry < closest) {
      closest = entry;
      first = i;
    }
  }
  return first;
}

function damage(enemies: Enemy[], index: number, gun: Gun) {
  const enemy = enemies[index];
  enemy.health =
    enemy.health <= (gun.executeAt ?? 0)
      ? 0
      : Math.max(0, enemy.health - gun.damage);
  enemy.flash = 0.08;
  if (enemy.health === 0) enemies.splice(index, 1);
}

function beamLength(beam: Beam, walls: readonly Wall[]) {
  const { x, y, dx, dy } = beam;
  if (x < floor.left || x >= floor.right || y < floor.top || y >= floor.bottom)
    return 0;
  const horizontal = dx
    ? ((dx > 0 ? floor.right : floor.left) - x) / dx
    : Infinity;
  const vertical = dy
    ? ((dy > 0 ? floor.bottom : floor.top) - y) / dy
    : Infinity;
  const length = Math.min(horizontal, vertical);
  return (
    length * Math.min(1, wallHit(walls, beam, dx * length, dy * length, 0))
  );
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
  const laser = weapon.gun.speed === 'instant';
  updateHeat(weapon, firing && laser, seconds);
  if (laser && weapon.overheated) firing = false;

  const interval = 1 / weapon.gun.rate;
  if (weapon.cooldown > 0) weapon.cooldown -= seconds;
  const beam = weapon.beam;
  beam.length = 0;
  const ready = weapon.cooldown <= timingTolerance;
  if (firing && weapon.gun.speed === 'instant') {
    // Track every frame, but apply damage only at the weapon's tick rate.
    aim(beam, player, weapon.gun, target);
    if (
      wallHit(walls, player, beam.x - player.x, beam.y - player.y, 0) ===
      Infinity
    ) {
      beam.length = beamLength(beam, walls);
    }
    if (ready && enemies && beam.length > 0) {
      for (let i = enemies.length - 1; i >= 0; i--) {
        if (hitDistance(beam, enemies[i], enemyRadius) <= beam.length)
          damage(enemies, i, weapon.gun);
      }
    }
  } else if (firing && ready && weapon.gun.speed !== 'instant') {
    fire(weapon.shots, player, weapon.gun, target, walls);
  }
  if (firing && ready) {
    weapon.cooldown = interval + Math.min(0, weapon.cooldown);
  } else if (!firing) {
    weapon.cooldown = Math.max(0, weapon.cooldown);
  }

  for (const shot of weapon.shots) {
    if (!shot.active) continue;
    const elapsed = shot.fresh ? interval - weapon.cooldown : seconds;
    shot.fresh = false;
    const travel = shot.gun.speed * elapsed;
    const impact = wallHit(
      walls,
      shot,
      shot.dx * travel,
      shot.dy * travel,
      shotRadius,
    );
    if (enemies) {
      const index = firstHit(shot, travel * Math.min(1, impact), enemies);
      if (index !== -1) {
        shot.active = false;
        damage(enemies, index, shot.gun);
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

// Step one pixel at a time along the dominant axis for crisp diagonal lines.
function drawBeam(ctx: CanvasRenderingContext2D, beam: Beam, color: string) {
  const { x, y, dx, dy, length } = beam;
  const steps = Math.ceil(length * Math.max(Math.abs(dx), Math.abs(dy)));
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    floor.left,
    floor.top,
    floor.right - floor.left,
    floor.bottom - floor.top,
  );
  ctx.clip();
  ctx.fillStyle = color;
  for (let layer = 0; layer < 2; layer++) {
    const pad = layer === 0 ? 1 : 0;
    ctx.globalAlpha = layer === 0 ? 0.35 : 1;
    for (let i = 0; i < steps; i++) {
      const t = (i * length) / steps;
      ctx.fillRect(
        Math.floor(x + dx * t) - pad,
        Math.floor(y + dy * t) - pad,
        1 + pad * 2,
        1 + pad * 2,
      );
    }
  }
  ctx.fillStyle = colors.k;
  ctx.fillRect(Math.floor(x), Math.floor(y), 2, 2);
  ctx.restore();
}

export function drawShots(ctx: CanvasRenderingContext2D, weapon: Weapon) {
  if (weapon.beam.length > 0) drawBeam(ctx, weapon.beam, weapon.gun.color);
  for (const shot of weapon.shots) {
    if (!shot.active) continue;
    const x = Math.round(shot.x);
    const y = Math.round(shot.y);
    if (shot.gun.executeAt) {
      ctx.fillStyle = shot.gun.color;
      for (let i = 0; i < 10; i++)
        ctx.fillRect(
          Math.round(x - shot.dx * i) - 1,
          Math.round(y - shot.dy * i) - 1,
          2,
          2,
        );
      ctx.fillStyle = colors.h;
      ctx.fillRect(x - 1, y - 1, 2, 2);
      continue;
    }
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
