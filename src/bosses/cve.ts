import type { Enemy } from '../enemy.ts';
import { playerRadius, type Player } from '../player.ts';
import { floor } from '../room.ts';
import type { Wave } from '../waves.ts';
import type { BaseBoss } from './boss.ts';
import { summonPackage } from './summon.ts';

export const cveHealth = 100;
const firewallDuration = 4;
const exposedDuration = 3;
const infectionRadius = 80;
const summonInterval = 3.5;
const corruptionInterval = 2.4;
export const warningDuration = 1;
export const patchSize = 44;
const lifetime = 3.2;

interface Patch {
  x: number;
  y: number;
  age: number;
}

export interface CveBoss extends BaseBoss {
  name: 'CVE';
  age: number;
  summon: number;
  corrupt: number;
  patches: Patch[];
  readonly shielded: boolean;
}

export function createCveBoss(): CveBoss {
  return {
    name: 'CVE',
    intro: 1.3,
    maxHealth: cveHealth,
    age: 0,
    summon: 0.8,
    corrupt: 1.6,
    patches: [],
    get shielded() {
      return this.age % (firewallDuration + exposedDuration) < firewallDuration;
    },
    get windingUp() {
      return this.corrupt <= 0.45;
    },
  };
}

export function updateCve(
  leader: Enemy,
  boss: CveBoss,
  wave: Wave,
  player: Player,
  seconds: number,
  cleaned: boolean,
) {
  boss.age += seconds;
  boss.summon -= seconds;
  boss.corrupt -= seconds;
  if (cleaned) {
    boss.summon = summonInterval;
    boss.corrupt = corruptionInterval;
  }
  if (leader.health && boss.summon <= 0) {
    summonPackage(leader, wave, player, 'malicious');
    summonPackage(leader, wave, player, 'malicious');
    boss.summon += summonInterval;
  }
  for (const enemy of wave.enemies) {
    if (enemy.kind === 'malicious' || enemy.kind === 'dependency')
      enemy.infected =
        leader.health > 0 &&
        Math.hypot(enemy.x - leader.x, enemy.y - leader.y) <= infectionRadius;
  }
  if (!leader.health) return;

  const half = patchSize / 2;
  for (const patch of boss.patches) patch.age += seconds;
  while (boss.patches.length && boss.patches[0].age >= lifetime)
    boss.patches.shift();
  if (boss.corrupt <= 0) {
    boss.patches.push({
      x: Math.round(
        Math.max(floor.left + half, Math.min(player.x, floor.right - half)),
      ),
      y: Math.round(
        Math.max(floor.top + half, Math.min(player.y, floor.bottom - half)),
      ),
      age: -warningDuration - boss.corrupt,
    });
    boss.corrupt += corruptionInterval;
  }
  for (const patch of boss.patches) {
    if (patch.age < 0) continue;
    const dx = Math.max(0, Math.abs(player.x - patch.x) - half);
    const dy = Math.max(0, Math.abs(player.y - patch.y) - half);
    if (Math.hypot(dx, dy) <= playerRadius) return patch;
  }
}
