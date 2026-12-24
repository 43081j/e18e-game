import { walkingLift, type Player } from './player.ts';
import { floor } from './room.ts';
import { pistolPose } from './sprites/pistol.ts';
import type { Target } from './targeting.ts';

const speed = 220;
const interval = 0.2;

interface Shot {
  active: boolean;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export function createWeapon() {
  return { cooldown: 0, shots: [] as Shot[] };
}

type Weapon = ReturnType<typeof createWeapon>;

function fire(shots: Shot[], player: Player, target?: Target) {
  // Reuse slots once their shots have left the room.
  let i = 0;
  while (i < shots.length && shots[i].active) i++;
  const shot = (shots[i] ??= { active: false, x: 0, y: 0, dx: 0, dy: 0 });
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

export function updateWeapon(
  weapon: Weapon,
  player: Player,
  firing: boolean,
  seconds: number,
  target?: Target,
) {
  let fresh: Shot | undefined;
  if (weapon.cooldown > 0) weapon.cooldown -= seconds;
  if (firing && weapon.cooldown <= 0) {
    fresh = fire(weapon.shots, player, target);
    weapon.cooldown = interval + weapon.cooldown;
  } else if (!firing) {
    weapon.cooldown = Math.max(0, weapon.cooldown);
  }

  for (const shot of weapon.shots) {
    if (!shot.active) continue;
    const elapsed = shot === fresh ? interval - weapon.cooldown : seconds;
    shot.x += shot.dx * speed * elapsed;
    shot.y += shot.dy * speed * elapsed;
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
    ctx.fillStyle = '#8be9fd';
    ctx.fillRect(x - 2, y - 1, 5, 3);
    ctx.fillRect(x - 1, y - 2, 3, 5);
    ctx.fillStyle = '#f8f8f2';
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
}
