import { slide, noWalls, type Wall } from './walls.ts';
import { drawSprite } from './sprites/draw.ts';
import { floor } from './room.ts';
import { colors, damageFlash } from './sprites/palette.ts';
import { weaponPose } from './sprites/weapon.ts';
import { catalogue, type Gun } from './loadout.ts';
import { back, front, profile } from './sprites/player.ts';

export const playerRadius = 8;
export const maxHealth = 5;
const immunityDuration = 1;
const knockbackDistance = 8;
const knockbackDuration = 0.12;
export const dashCooldown = 1.25;
const dashDuration = 0.14;
const dashDistance = 48;
const trailDuration = 0.12;

interface Afterimage {
  x: number;
  y: number;
  remaining: number;
}

export function createPlayer() {
  return {
    x: (floor.left + floor.right) / 2,
    y: (floor.top + floor.bottom) / 2,
    facing: { x: 0, y: 1 },
    stride: 0,
    health: maxHealth,
    shield: 0,
    immunity: 0,
    dash: {
      remaining: 0,
      cooldown: 0,
      trail: [] as Afterimage[],
      facing: { x: 0, y: 1 },
    },
    knockback: { x: 0, y: 0, remaining: 0 },
  };
}

export type Player = ReturnType<typeof createPlayer>;
const speed = 80;

export function updateHealth(
  player: Player,
  source: { x: number; y: number } | undefined,
  seconds: number,
) {
  player.immunity = Math.max(0, player.immunity - seconds);
  if (
    !source ||
    player.dash.remaining > 0 ||
    player.immunity > 0 ||
    player.health === 0
  )
    return;

  if (player.shield) player.shield--;
  else player.health--;
  player.immunity = immunityDuration;
  const dx = player.x - source.x;
  const dy = player.y - source.y;
  const distance = Math.hypot(dx, dy);
  const push = player.knockback;
  push.x = distance ? dx / distance : -player.facing.x;
  push.y = distance ? dy / distance : -player.facing.y;
  push.remaining = knockbackDuration;
}

function faceMovement(player: Player, keys: ReadonlySet<string>) {
  const dx =
    Number(keys.has('KeyD') || keys.has('ArrowRight')) -
    Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  const dy =
    Number(keys.has('KeyS') || keys.has('ArrowDown')) -
    Number(keys.has('KeyW') || keys.has('ArrowUp'));
  const length = Math.hypot(dx, dy);
  if (length) {
    player.facing.x = dx / length;
    player.facing.y = dy / length;
  }
  return length;
}

export function startDash(player: Player, keys: ReadonlySet<string>) {
  const { dash } = player;
  if (dash.cooldown > 0 || !player.health) return;
  faceMovement(player, keys);
  dash.facing.x = player.facing.x;
  dash.facing.y = player.facing.y;
  dash.remaining = dashDuration;
  dash.cooldown = dashCooldown;
  player.knockback.remaining = 0;
  player.stride = 0;
}

export function movePlayer(
  player: Player,
  keys: ReadonlySet<string>,
  seconds: number,
  walls: readonly Wall[] = noWalls,
  speedFactor = 1,
) {
  const { dash } = player;
  dash.cooldown = Math.max(0, dash.cooldown - seconds);
  for (const echo of dash.trail) echo.remaining -= seconds;
  while (dash.trail.length && dash.trail[0].remaining <= 0) dash.trail.shift();
  if (dash.remaining > 0) {
    const elapsed = Math.min(seconds, dash.remaining);
    const distance = (dashDistance * elapsed) / dashDuration;
    const last = dash.trail.at(-1);
    if (!last || Math.hypot(last.x - player.x, last.y - player.y) >= 7) {
      dash.trail.push({ x: player.x, y: player.y, remaining: trailDuration });
    }
    moveTo(
      player,
      player.x + dash.facing.x * distance,
      player.y + dash.facing.y * distance,
      walls,
    );
    dash.remaining -= elapsed;
    seconds -= elapsed;
    if (seconds <= 0) return;
  }
  const length = faceMovement(player, keys);
  const push = player.knockback;
  if (!length && !push.remaining) {
    player.stride = 0;
    return;
  }
  const walk = length ? speed * speedFactor * seconds : 0;
  // Use the change in remaining distance so the push eases out at any frame rate.
  const before = push.remaining / knockbackDuration;
  push.remaining = Math.max(0, push.remaining - seconds);
  const after = push.remaining / knockbackDuration;
  const recoil = knockbackDistance * (before * before - after * after);
  const x = player.x + player.facing.x * walk + push.x * recoil;
  const y = player.y + player.facing.y * walk + push.y * recoil;
  const distance = moveTo(player, x, y, walls);
  player.stride = length && distance ? (player.stride + distance) % 16 : 0;
}

export function moveTo(
  player: Player,
  x: number,
  y: number,
  walls: readonly Wall[],
) {
  const nextX = Math.max(floor.left + 7, Math.min(floor.right - 7, x));
  const nextY = Math.max(floor.top + 9, Math.min(floor.bottom - 9, y));
  const oldX = player.x;
  const oldY = player.y;
  slide(player, nextX, nextY, walls);
  return Math.hypot(player.x - oldX, player.y - oldY);
}

export function walkingLift(player: Player) {
  return Math.floor(player.stride / 4) % 2;
}

export function drawDashTrail(ctx: CanvasRenderingContext2D, player: Player) {
  const { trail, facing } = player.dash;
  if (!trail.length) return;
  const pose = facing.y < 0 ? back : facing.y > 0 ? front : profile;
  for (const echo of trail) {
    ctx.save();
    ctx.globalAlpha = (0.45 * echo.remaining) / trailDuration;
    ctx.translate(Math.round(echo.x), Math.round(echo.y));
    if (facing.x < 0) ctx.scale(-1, 1);
    drawSprite(ctx, pose, -7, -8, colors.f);
    ctx.restore();
  }
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: Player,
  equipped: Gun | null = catalogue[0],
) {
  const step = Math.floor(player.stride / 4);
  const { x, y } = player.facing;
  const pose = y < 0 ? back : y > 0 ? front : profile;
  const tint =
    player.immunity > immunityDuration - 0.08 ? damageFlash : undefined;
  ctx.save();
  if (player.immunity > 0 && !tint) ctx.globalAlpha = 0.6;
  ctx.translate(Math.round(player.x), Math.round(player.y));
  if (x < 0) ctx.scale(-1, 1);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-7, 5, 14, 3);
  for (const leg of [-1, 1]) {
    const foot = step === (leg === -1 ? 1 : 3) ? 3 : 5;
    ctx.fillStyle = tint ?? colors['0'];
    ctx.fillRect(leg * 2 - 2, foot, 4, 4);
    ctx.fillStyle = tint ?? colors['e'];
    ctx.fillRect(leg * 2 - 1, foot + 1, 2, 1);
    ctx.fillStyle = tint ?? colors['9'];
    ctx.fillRect(leg * 2 - 1, foot + 2, 2, 1);
  }
  ctx.translate(-7, -8 - walkingLift(player));
  drawSprite(ctx, pose, 0, 0, tint);
  if (x && y) {
    // Show the projecting edge of the viewer on diagonal turns.
    ctx.fillStyle = tint ?? colors['0'];
    ctx.fillRect(10, 4, 4, 5);
    ctx.fillStyle = tint ?? colors['6'];
    ctx.fillRect(11, 5, 2, 3);
    ctx.fillStyle = tint ?? colors['8'];
    ctx.fillRect(11, 5, 2, 1);
  }
  if (equipped) {
    const gun = weaponPose(equipped.sprites, player.facing);
    drawSprite(ctx, gun.rows, 7 + gun.left, 8 + gun.top, tint, equipped.color);
  }
  ctx.restore();
}
