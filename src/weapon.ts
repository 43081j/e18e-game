import { blastDuration, drawBlast } from './blast.ts';
import { splitBundles } from './bundle.ts';
import { chainDuration, drawChain, nextLink } from './chain.ts';
import { drawSprite } from './sprites/draw.ts';
import { drawPackage } from './sprites/pnpm.ts';
import { viteShot } from './sprites/vite.ts';
import { bundle } from './sprites/webpack.ts';
import {
  catalogue,
  pnpmVersions,
  type Gun,
  type ProjectileGun,
} from './loadout.ts';
import { wallHit, noWalls, type Wall } from './walls.ts';
import type { Enemy } from './enemy.ts';
import { moveTo, walkingLift, type Player } from './player.ts';
import { floor } from './room.ts';
import { colors } from './sprites/palette.ts';
import { weaponPose } from './sprites/weapon.ts';
import type { Target } from './targeting.ts';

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
  radius: number;
  impactTime: number;
  links?: Enemy[];
}

interface Beam extends Ray {
  length: number;
}

export function createWeapon() {
  const beam: Beam = { x: 0, y: 0, dx: 0, dy: 0, length: 0 };
  return {
    gun: catalogue[0],
    pnpmVersion: 1,
    versionTime: 0,
    get activeGun(): Gun {
      return this.gun === pnpmVersions[0]
        ? pnpmVersions[this.pnpmVersion - 1]
        : this.gun;
    },
    cooldown: 0,
    charging: false,
    shots: [] as Shot[],
    kills: [] as Enemy[],
    beam,
    heat: 0,
    overheated: false,
  };
}

type Weapon = ReturnType<typeof createWeapon>;

const upgradeSeconds = 0.8;
const downgradeSeconds = 1.2;

function updateVersion(weapon: Weapon, firing: boolean, seconds: number) {
  // Signed time tracks uninterrupted firing (+) or recovery (-).
  if (firing && weapon.gun === pnpmVersions[0]) {
    weapon.versionTime = Math.max(0, weapon.versionTime) + seconds;
    if (weapon.versionTime >= upgradeSeconds - timingTolerance) {
      weapon.pnpmVersion = Math.min(
        pnpmVersions.length,
        weapon.pnpmVersion + 1,
      );
      weapon.versionTime -= upgradeSeconds;
    }
  } else if (weapon.pnpmVersion > 1) {
    weapon.versionTime = Math.min(0, weapon.versionTime) - seconds;
    if (weapon.versionTime <= -downgradeSeconds + timingTolerance) {
      weapon.pnpmVersion--;
      weapon.versionTime += downgradeSeconds;
    }
  } else {
    weapon.versionTime = 0;
  }
}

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
  while (i < shots.length && (shots[i].active || shots[i].impactTime > 0)) i++;
  const shot = (shots[i] ??= {
    gun: spec,
    active: false,
    fresh: false,
    radius: shotRadius,
    impactTime: 0,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
  });
  if (shot.links) shot.links.length = 0;
  shot.gun = spec;
  shot.radius = spec.radius ?? shotRadius;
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
    if (distance > (spec.longBarrel ? (target.radius ?? 0) : 0)) {
      shot.dx = dx / distance;
      shot.dy = dy / distance;
    }
  }
}

function fire(
  weapon: Weapon,
  player: Player,
  gun: ProjectileGun,
  target: Target | undefined,
  walls: readonly Wall[],
  enemies?: Enemy[],
) {
  const { shots } = weapon;
  const first = acquireShot(shots, gun);
  aim(first, player, gun, target);
  const { x, y, dx, dy } = first;
  const scatter = gun.scatter;
  const radius = first.radius;
  const blocked = Math.min(
    wallHit(walls, player, x - player.x, y - player.y, radius),
    floorExit(player.x, player.y, x - player.x, y - player.y, radius),
  );
  if (blocked !== Infinity) {
    first.x = player.x + (x - player.x) * blocked;
    first.y = player.y + (y - player.y) * blocked;
    detonate(first, enemies, walls, weapon.kills);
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
  if (scatter?.recoil) {
    moveTo(
      player,
      player.x - dx * scatter.recoil,
      player.y - dy * scatter.recoil,
      walls,
    );
  }
}

// Distance along the ray to the first point inside the enemy hitbox.
function hitDistance(ray: Ray, enemy: Enemy, padding = 0) {
  const radius = enemy.radius + padding;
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
    const entry = hitDistance(shot, enemies[i], shot.radius);
    if (entry <= travel && entry < closest) {
      closest = entry;
      first = i;
    }
  }
  return first;
}

function damage(enemies: Enemy[], index: number, gun: Gun, kills: Enemy[]) {
  const enemy = enemies[index];
  enemy.health =
    enemy.health <= (gun.executeAt ?? 0)
      ? 0
      : Math.max(0, enemy.health - gun.damage);
  enemy.flash = 0.08;
  if (enemy.health === 0) {
    // Chains stay in head-to-tail order. The next segment now leads its own group.
    const next = enemies[index + 1];
    if (next?.link?.ahead === enemy) next.link = undefined;
    kills.push(enemy);
    enemies.splice(index, 1);
  }
}

function chainHit(
  shot: Shot,
  enemies: Enemy[],
  index: number,
  walls: readonly Wall[],
  kills: Enemy[],
) {
  const chain = shot.gun.chain;
  if (!chain) return;
  const links = (shot.links ??= []);
  while (index !== -1) {
    links.push(enemies[index]);
    damage(enemies, index, shot.gun, kills);
    if (links.length >= chain.targets) break;
    index = nextLink(enemies, links, chain.range, walls);
  }
  if (links.length > 1) shot.impactTime = chainDuration;
}

function detonate(
  shot: Shot,
  enemies: Enemy[] | undefined,
  walls: readonly Wall[],
  kills: Enemy[],
) {
  shot.active = false;
  const radius = shot.gun.blastRadius;
  if (!radius) return;
  shot.impactTime = blastDuration;
  if (!enemies) return;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const dx = enemies[i].x - shot.x;
    const dy = enemies[i].y - shot.y;
    if (
      dx * dx + dy * dy <= radius * radius &&
      wallHit(walls, shot, dx, dy, 0) === Infinity
    )
      damage(enemies, i, shot.gun, kills);
  }
}

function floorExit(
  x: number,
  y: number,
  dx: number,
  dy: number,
  padding: number,
) {
  const distance = boundaryDistance(x, y, dx, dy, padding);
  return distance < 1 ? distance : Infinity;
}

function boundaryDistance(
  x: number,
  y: number,
  dx: number,
  dy: number,
  padding: number,
) {
  const horizontal = dx
    ? ((dx > 0 ? floor.right - padding : floor.left + padding) - x) / dx
    : Infinity;
  const vertical = dy
    ? ((dy > 0 ? floor.bottom - padding : floor.top + padding) - y) / dy
    : Infinity;
  return Math.max(0, Math.min(horizontal, vertical));
}

function beamLength(beam: Beam, walls: readonly Wall[]) {
  const { x, y, dx, dy } = beam;
  if (x < floor.left || x >= floor.right || y < floor.top || y >= floor.bottom)
    return 0;
  const length = boundaryDistance(x, y, dx, dy, 0);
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
  weapon.kills.length = 0;
  updateVersion(weapon, firing, seconds);
  const gun = weapon.activeGun;
  const laser = gun.speed === 'instant';
  updateHeat(weapon, firing && laser, seconds);
  if (laser && weapon.overheated) firing = false;

  const interval = 1 / gun.rate;
  const chargeTime = gun.speed === 'instant' ? 0 : (gun.chargeTime ?? 0);
  if (!chargeTime) weapon.charging = false;
  // The charge occupies the final part of the firing interval. A tap
  // commits to one launch, even if Space is released while it charges.
  if (weapon.cooldown > 0 || (chargeTime && firing)) weapon.cooldown -= seconds;
  if (
    chargeTime &&
    firing &&
    !weapon.charging &&
    weapon.cooldown <= timingTolerance
  ) {
    weapon.charging = true;
    weapon.cooldown += chargeTime;
  }
  firing ||= weapon.charging;
  const beam = weapon.beam;
  beam.length = 0;
  const ready = weapon.cooldown <= timingTolerance;
  if (firing && gun.speed === 'instant') {
    // Track every frame, but apply damage only at the weapon's tick rate.
    aim(beam, player, gun, target);
    if (
      wallHit(walls, player, beam.x - player.x, beam.y - player.y, 0) ===
      Infinity
    ) {
      beam.length = beamLength(beam, walls);
    }
    if (ready && enemies && beam.length > 0) {
      for (let i = enemies.length - 1; i >= 0; i--) {
        if (hitDistance(beam, enemies[i]) <= beam.length)
          damage(enemies, i, gun, weapon.kills);
      }
    }
  } else if (firing && ready && gun.speed !== 'instant') {
    fire(weapon, player, gun, target, walls, enemies);
  }
  if (firing && ready) {
    weapon.charging = false;
    weapon.cooldown = interval - chargeTime + Math.min(0, weapon.cooldown);
  } else if (!firing) {
    weapon.cooldown = Math.max(0, weapon.cooldown);
  }

  for (const shot of weapon.shots) {
    if (!shot.active) {
      if (shot.impactTime > 0)
        shot.impactTime = Math.max(0, shot.impactTime - seconds);
      continue;
    }
    const elapsed = shot.fresh
      ? interval - chargeTime - weapon.cooldown
      : seconds;
    shot.fresh = false;
    advanceShot(shot, elapsed, enemies, walls, weapon.kills);
  }
  if (enemies) splitBundles(enemies, weapon.kills, player, walls);
}

function advanceShot(
  shot: Shot,
  elapsed: number,
  enemies: Enemy[] | undefined,
  walls: readonly Wall[],
  kills: Enemy[],
) {
  const travel = shot.gun.speed * elapsed;
  const radius = shot.radius;
  const edge = boundaryDistance(shot.x, shot.y, shot.dx, shot.dy, radius);
  const impact = wallHit(
    walls,
    shot,
    shot.dx * travel,
    shot.dy * travel,
    radius,
  );
  const limit = Math.min(travel * Math.min(1, impact), edge);
  const index = enemies ? firstHit(shot, limit, enemies) : -1;
  const distance =
    enemies && index !== -1 ? hitDistance(shot, enemies[index], radius) : limit;
  shot.x += shot.dx * distance;
  shot.y += shot.dy * distance;
  if (index !== -1 || impact !== Infinity || edge <= travel) {
    if (enemies && index !== -1) {
      if (shot.gun.chain) chainHit(shot, enemies, index, walls, kills);
      else if (!shot.gun.blastRadius) damage(enemies, index, shot.gun, kills);
    }
    detonate(shot, enemies, walls, kills);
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
    if (shot.impactTime > 0 && shot.links?.length)
      drawChain(ctx, shot.links, shot.gun.color, shot.impactTime);
    if (shot.impactTime > 0 && shot.gun.blastRadius) {
      drawBlast(
        ctx,
        Math.round(shot.x),
        Math.round(shot.y),
        shot.gun.blastRadius,
        shot.impactTime,
      );
    }
    if (!shot.active) continue;
    const x = Math.round(shot.x);
    const y = Math.round(shot.y);
    if (shot.gun.projectileStyle === 'package') {
      drawPackage(ctx, x, y, shot.radius);
      continue;
    }
    if (shot.gun.projectileStyle === 'v') {
      drawSprite(ctx, viteShot, x - 3, y - 3);
      continue;
    }
    if (shot.gun.projectileStyle === 'bundle') {
      drawSprite(ctx, bundle, x - 5, y - 5);
      continue;
    }
    if (shot.gun.projectileStyle === 'tracer') {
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
    ctx.fillStyle = colors.g;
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
