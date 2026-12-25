import type { Enemy } from '../enemy.ts';
import { playerRadius, type Player } from '../player.ts';
import { floor } from '../room.ts';
import type { Wave } from '../waves.ts';
import type { BaseBoss } from './boss.ts';

export const folderHealth = 50;
export const folderRadius = 26;
export const windup = 0.85;
const slamInterval = 4.8;
const installInterval = 3.8;

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  crossed: boolean;
}

export interface FolderBoss extends BaseBoss {
  name: 'node_modules';
  stage: number;
  slam: number;
  install: number;
  installs: number;
  ring?: Shockwave;
}

export function createFolderBoss(): FolderBoss {
  return {
    name: 'node_modules',
    maxHealth: folderHealth,
    intro: 1.3,
    stage: 0,
    slam: 3,
    install: installInterval,
    installs: 0,
    get windingUp() {
      return this.slam <= windup;
    },
  };
}

const maxSummons = 4;
const ringSpeed = 112;
const ringWidth = 3;
// Eject packages on the far side first so they cannot land on the player.
function shed(
  folder: Enemy,
  wave: Wave,
  player: Player,
  kind: 'dependency' | 'microdependency',
) {
  if (wave.enemies.length > maxSummons) return false;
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
    if (wave.enemies.some((enemy) => Math.hypot(x - enemy.x, y - enemy.y) < 16))
      continue;
    wave.spawnEnemy(x, y, kind);
    return true;
  }
  return false;
}

export function updateFolder(
  folder: Enemy,
  boss: FolderBoss,
  wave: Wave,
  player: Player,
  seconds: number,
  cleaned: boolean,
) {
  if (!folder.health) return undefined;
  // Each quarter lost permanently strips one layer, even after an install.
  while (
    boss.stage < 3 &&
    folder.health <= (boss.maxHealth * (3 - boss.stage)) / 4
  ) {
    boss.stage++;
    folder.radius -= 3;
    if (!cleaned) shed(folder, wave, player, 'microdependency');
  }
  if (cleaned) boss.install = installInterval;
  boss.install -= seconds;
  if (boss.install <= 0 && !boss.windingUp) {
    boss.install = installInterval;
    if (shed(folder, wave, player, 'dependency')) {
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
