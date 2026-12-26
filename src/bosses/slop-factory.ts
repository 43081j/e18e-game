import { growSlop, growthInterval, stages } from '../ai-slop.ts';
import type { Enemy } from '../enemy.ts';
import type { Player } from '../player.ts';
import type { Wave } from '../waves.ts';
import type { BaseBoss } from './boss.ts';

export const generatorHealth = 30;
export const coreHealth = 60;
export const generatorOffset = 52;
const products = ['dependency', 'bundle', 'chain'] as const;
const packageInterval = 3.6;
const slopInterval = 5;
const warning = 0.45;

export interface FactoryBoss extends BaseBoss {
  name: 'The Slop Factory';
  left: Enemy;
  right: Enemy;
  age: number;
  packages: number;
  slops: number;
  packageTimer: number;
  slopTimer: number;
  volleyTimer: number;
  volleys: number;
  readonly locked: boolean;
}

export function createFactoryBoss(left: Enemy, right: Enemy): FactoryBoss {
  return {
    name: 'The Slop Factory',
    left,
    right,
    maxHealth: coreHealth + 2 * generatorHealth,
    intro: 1.5,
    age: 0,
    packages: 0,
    slops: 0,
    packageTimer: 1,
    slopTimer: 2.4,
    volleyTimer: 1.5,
    volleys: 0,
    get locked() {
      return this.left.health > 0 || this.right.health > 0;
    },
    get windingUp() {
      return !this.locked && this.volleyTimer <= warning;
    },
  };
}

function produce(boss: FactoryBoss, wave: Wave, player: Player) {
  const { left, right } = boss;
  const y = left.y + 36;
  let slops = 0;
  let outletBlocked = false;
  let packages = 0;
  for (const enemy of wave.enemies) {
    if (enemy.slop) {
      slops++;
      if (Math.hypot(enemy.x - right.x, enemy.y - y) < 32) outletBlocked = true;
    } else if (!enemy.boss && enemy.kind !== 'generator') packages++;
  }
  const interval = left.health && right.health ? 1 : 0.75;
  if (left.health && boss.packageTimer <= 0 && packages < 4) {
    const kind = products[boss.packages % products.length];
    // The chain extends left from the conveyor. Keep the entire lane clear.
    const dx =
      kind === 'chain' ? Math.max(0, player.x - left.x) : player.x - left.x;
    if (Math.hypot(dx, player.y - y) >= 40) {
      if (kind === 'chain') wave.spawnChain(left.x, y, -1);
      else wave.spawnEnemy(left.x, y, kind);
      boss.packages++;
      boss.packageTimer = packageInterval * interval;
    }
  }
  // Fully grown slop is stationary. Route the next one beside it.
  const x = right.x + (outletBlocked ? 36 : 0);
  if (
    right.health &&
    boss.slopTimer <= 0 &&
    slops < 2 &&
    Math.hypot(player.x - x, player.y - y) >= 44
  ) {
    const enemy = wave.spawnEnemy(x, y, 'ai-slop');
    const stage = Math.min(boss.slops, stages.length - 1);
    growSlop(enemy, enemy.slop!, stage * growthInterval);
    boss.slops++;
    boss.slopTimer = slopInterval * interval;
  }
}

export function updateFactory(
  core: Enemy,
  boss: FactoryBoss,
  wave: Wave,
  player: Player,
  seconds: number,
  cleaned: boolean,
) {
  if (!core.health) return;
  boss.age += seconds;
  if (cleaned) {
    boss.packageTimer = packageInterval;
    boss.slopTimer = slopInterval;
    boss.volleyTimer = 1.5;
    return;
  }
  if (boss.locked) {
    boss.packageTimer -= seconds;
    boss.slopTimer -= seconds;
    produce(boss, wave, player);
    return;
  }
  boss.volleyTimer -= seconds;
  if (boss.volleyTimer > 0) return;
  const heat = 1 - core.health / core.maxHealth;
  const ring = boss.volleys % 2 === 0;
  const count = ring ? 14 + 2 * Math.floor(heat * 3) : 5;
  const aim = Math.atan2(player.y - core.y, player.x - core.x);
  for (let i = 0; i < count; i++) {
    const angle = ring
      ? (2 * Math.PI * i) / count + boss.volleys * 0.17
      : aim + (i - 2) * 0.24;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    wave.shots.push({
      x: core.x + dx * 16,
      y: core.y + dy * 16,
      dx,
      dy,
      radius: 3,
    });
  }
  boss.volleys++;
  boss.volleyTimer += 1.65 - heat * 0.85;
}
