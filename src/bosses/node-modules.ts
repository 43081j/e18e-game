import { summonPackage } from './summon.ts';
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

const ringSpeed = 112;
const ringWidth = 3;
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
    if (!cleaned) summonPackage(folder, wave, player, 'microdependency');
  }
  if (cleaned) boss.install = installInterval;
  boss.install -= seconds;
  if (boss.install <= 0 && !boss.windingUp) {
    boss.install = installInterval;
    if (summonPackage(folder, wave, player, 'dependency')) {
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
