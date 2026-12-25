import { createEnemy, type Enemy } from './enemy.ts';
import { playerRadius, type Player } from './player.ts';
import { floor } from './room.ts';
import { colors } from './sprites/palette.ts';
import {
  windup,
  installInterval,
  slamInterval,
  type Boss,
} from './boss-state.ts';

const maxSummons = 4;
const ringSpeed = 112;
const ringWidth = 3;
// Eject packages on the far side first so they cannot land on the player.
function shed(
  folder: Enemy,
  enemies: Enemy[],
  player: Player,
  kind: 'dependency' | 'microdependency',
) {
  if (enemies.length > maxSummons) return false;
  const away = Math.atan2(folder.y - player.y, folder.x - player.x);
  const distance = folder.radius + 14;
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const angle = away + (turn * Math.PI) / 4;
    const x = folder.x + Math.cos(angle) * distance;
    const y = folder.y + Math.sin(angle) * distance;
    if (
      x < floor.left + 8 ||
      x > floor.right - 8 ||
      y < floor.top + 8 ||
      y > floor.bottom - 8
    )
      continue;
    if (Math.hypot(x - player.x, y - player.y) < 34) continue;
    if (enemies.some((enemy) => Math.hypot(x - enemy.x, y - enemy.y) < 16))
      continue;
    enemies.push(createEnemy(x, y, kind));
    return true;
  }
  return false;
}

export function updateBoss(
  folder: Enemy,
  boss: Boss,
  enemies: Enemy[],
  player: Player,
  seconds: number,
  cleaned = false,
) {
  // Each quarter lost permanently strips one layer, even after an install.
  while (
    boss.stage < 3 &&
    folder.health <= (boss.maxHealth * (3 - boss.stage)) / 4
  ) {
    boss.stage++;
    folder.radius -= 3;
    if (!cleaned) shed(folder, enemies, player, 'microdependency');
  }
  if (cleaned) boss.install = installInterval;
  boss.install -= seconds;
  if (boss.install <= 0 && !boss.windingUp) {
    boss.install = installInterval;
    if (shed(folder, enemies, player, 'dependency')) {
      boss.installs++;
      if (boss.installs % 2 === 0)
        folder.health = Math.min(boss.maxHealth, folder.health + 2);
    }
  }
  let travelTime = seconds;
  boss.slam -= seconds;
  if (boss.slam <= 0) {
    travelTime = -boss.slam;
    boss.slam += slamInterval;
    boss.ring = {
      x: folder.x,
      y: folder.y,
      radius: folder.radius,
      crossed: false,
    };
  }
  const ring = boss.ring;
  if (!ring) return undefined;
  const distance = Math.hypot(ring.x - player.x, ring.y - player.y);
  ring.radius += travelTime * ringSpeed;
  if (
    ring.radius >
    Math.hypot(
      Math.max(ring.x - floor.left, floor.right - ring.x),
      Math.max(ring.y - floor.top, floor.bottom - ring.y),
    )
  )
    boss.ring = undefined;
  // A dash through the leading edge evades the entire ring.
  if (!ring.crossed && distance <= ring.radius + playerRadius + ringWidth) {
    ring.crossed = true;
    return ring;
  }
  return undefined;
}

export function drawShockwave(
  ctx: CanvasRenderingContext2D,
  folder: Enemy,
  boss: Boss,
) {
  const ring = boss.ring;
  if (!ring && !boss.windingUp) return;
  const { x, y } = ring ?? folder;
  const radius = ring
    ? ring.radius
    : folder.radius + 5 + Math.round((12 * boss.slam) / windup);
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    floor.left,
    floor.top,
    floor.right - floor.left,
    floor.bottom - floor.top,
  );
  ctx.clip();
  const step = (ring ? 2 : 6) / radius;
  for (let angle = 0; angle < 2 * Math.PI; angle += step) {
    const px = Math.round(x + Math.cos(angle) * radius);
    const py = Math.round(y + Math.sin(angle) * radius);
    ctx.fillStyle = colors.j;
    ctx.fillRect(px - 2, py - 2, 5, 5);
    ctx.fillStyle = ring ? colors.m : colors.i;
    ctx.fillRect(px - 1, py - 1, 3, 3);
    ctx.fillStyle = colors.k;
    ctx.fillRect(px, py, 1, 1);
  }
  ctx.restore();
}
