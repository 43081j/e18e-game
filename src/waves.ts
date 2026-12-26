import { endlessTier } from './campaign.ts';
import { updateHallucination } from './hallucination.ts';
import { linkPackages } from './dual-package.ts';
import { rollContributorPickup, type Contributor } from './contributor.ts';
import { growSlop, growthInterval } from './ai-slop.ts';
import {
  planWave,
  isBoss,
  activeLimit,
  spawnInterval,
  type Spawn,
} from './wave-plan.ts';
import type { EnemyShot } from './enemy-shots.ts';
import type { Heart } from './hearts.ts';
import { createRoutes, nextLayout } from './walls.ts';
import { enemyIntros } from './enemy-intro.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';

const timerTolerance = 1e-9;
const introductionInterval = 1.6;
const minimumDistance = 80;
const chainLength = 5;
const linkSpacing = 18;
const chainSpan = (chainLength - 1) * linkSpacing;
const swarmSpacing = 16;
const left = floor.left + 24;
const right = floor.right - 24;
const top = floor.top + 24;
const bottom = floor.bottom - 24;
const middle = (left + right) / 2;
const entrances = [
  { x: right, y: top },
  { x: left, y: bottom },
  { x: right, y: bottom },
  { x: left, y: top },
  { x: middle, y: bottom },
  { x: middle, y: top },
];

export function createWave(number = 1) {
  const plan = planWave(number);
  return {
    number,
    pickup: rollContributorPickup(number),
    contributor: undefined as Contributor | undefined,
    routes: createRoutes(isBoss(plan[0]) ? [] : undefined),
    plan,
    pending: plan.length,
    delay: 0,
    get enemySpeed() {
      return 1 + Math.min(0.4, endlessTier(this.number) * 0.05);
    },
    get leader() {
      const first = this.enemies[0];
      return first?.boss ? first : undefined;
    },
    get cleared() {
      return this.pending === 0 && this.enemies.length === 0;
    },
    entrance: 0,
    seen: new Set<Enemy['kind']>(),
    introduction: undefined as Enemy['kind'] | undefined,
    enemies: [] as Enemy[],
    repairs: new Map<Enemy, (typeof entrances)[number]>(),
    spawnEnemy(x: number, y: number, kind: Enemy['kind']) {
      const enemy = createEnemy(x, y, kind);
      const { boss } = enemy;
      if (boss) {
        const factor = 1 + endlessTier(this.number) * 0.25;
        boss.maxHealth = scaleHealth(enemy, factor);
        if (boss.name === 'The Slop Factory') {
          boss.maxHealth += scaleHealth(boss.left, factor);
          boss.maxHealth += scaleHealth(boss.right, factor);
        }
      }
      this.enemies.push(enemy);
      if (enemyIntros[kind] && !this.seen.has(kind)) {
        this.seen.add(kind);
        this.introduction ??= kind;
      }
      if (boss?.name === 'The Slop Factory')
        this.enemies.push(boss.left, boss.right);
      return enemy;
    },
    spawnChain(x: number, y: number, direction: number) {
      let ahead: Enemy | undefined;
      for (let i = chainLength - 1; i >= 0; i--) {
        const segment = this.spawnEnemy(
          x + direction * i * linkSpacing,
          y,
          'chain',
        );
        if (ahead) segment.link = { ahead, path: [ahead.x, ahead.y] };
        ahead = segment;
      }
    },
    hearts: [] as Heart[],
    shots: [] as EnemyShot[],
  };
}

export type Wave = ReturnType<typeof createWave>;

function scaleHealth(enemy: Enemy, factor: number) {
  enemy.maxHealth = Math.round(enemy.maxHealth * factor);
  enemy.health = enemy.maxHealth;
  return enemy.maxHealth;
}

function spawnPair(wave: Wave, player: Player, group: 'dual' | 'slop-pair') {
  // Use the diagonal that keeps both instances away from the player.
  const nearerLeft = player.x < middle;
  const nearerBottom = player.y >= (top + bottom) / 2;
  const leftHigh = nearerLeft === nearerBottom;
  const inset = 8;
  const high = floor.top + inset;
  const low = floor.bottom - inset;
  const a = wave.spawnEnemy(
    left,
    leftHigh ? high : low,
    group === 'dual' ? 'esm' : 'ai-slop',
  );
  const b = wave.spawnEnemy(
    right,
    leftHigh ? low : high,
    group === 'dual' ? 'commonjs' : 'ai-slop',
  );
  if (group === 'dual') linkPackages(a, b);
  // Send the swarm from the other diagonal.
  wave.entrance = leftHigh ? 0 : 2;
}

function groupSize(group: Spawn) {
  if (group === 'chain') return chainLength;
  if (group === 'swarm') return 3;
  if (group === 'slop-pair' || group === 'dual') return 2;
  return 1;
}

function spawn(wave: Wave, player: Player, group: Spawn) {
  if (group === 'factory') {
    const y = floor.top + 48;
    wave.spawnEnemy(middle, y, group);
    // Start clear of the machinery, facing both production lines.
    player.x = middle;
    player.y = floor.bottom - 40;
    player.facing = { x: 0, y: -1 };
    return true;
  }
  if (isBoss(group)) {
    const x = player.x < middle ? floor.right - 60 : floor.left + 60;
    wave.spawnEnemy(x, (top + bottom) / 2, group);
    return true;
  }
  if (group === 'slop-pair' || group === 'dual') {
    spawnPair(wave, player, group);
    return true;
  }
  let clearance = minimumDistance;
  if (group === 'chain') clearance += chainSpan;
  if (group === 'swarm') clearance += swarmSpacing;
  for (let i = 0; i < entrances.length; i++) {
    const entrance = entrances[wave.entrance];
    const { x, y } = entrance;
    wave.entrance = (wave.entrance + 1) % entrances.length;
    if (Math.hypot(x - player.x, y - player.y) < clearance) continue;
    if (group === 'repair-pair') {
      // The Polyfill gets the introduction when the Bundle calls for help.
      const bundle = createEnemy(x, y, 'bundle');
      wave.enemies.push(bundle);
      wave.repairs.set(bundle, entrance);
    } else if (group === 'chain') {
      // The horizontal lanes along the top and bottom are clear of cover.
      if (x === middle) continue;
      wave.spawnChain(x, y, x === left ? 1 : -1);
    } else if (group === 'swarm') {
      const lead = y === top ? swarmSpacing : -swarmSpacing;
      wave.spawnEnemy(x, y + lead, 'microdependency');
      wave.spawnEnemy(x - swarmSpacing, y, 'microdependency');
      wave.spawnEnemy(x + swarmSpacing, y, 'microdependency');
    } else if (group === 'grown-slop') {
      const enemy = wave.spawnEnemy(x, y, 'ai-slop');
      growSlop(enemy, enemy.slop!, growthInterval, wave.routes.walls);
    } else {
      wave.spawnEnemy(x, y, group);
    }
    return true;
  }
  return false;
}

export function nextWave(wave: Wave, player: Player) {
  if (!wave.cleared) return;
  wave.number++;
  wave.repairs.clear();
  wave.introduction = undefined;
  wave.plan = planWave(wave.number);
  wave.routes = createRoutes(
    isBoss(wave.plan[0]) ? [] : nextLayout(wave.routes.walls, player),
  );
  wave.pending = wave.plan.length;
  wave.pickup = rollContributorPickup(wave.number);
  wave.delay = 0;
}

function updateDual(wave: Wave, player: Player, seconds: number) {
  for (const survivor of wave.enemies) {
    const link = survivor.dual;
    if (!link || link.other.health) continue;
    link.remaining -= seconds;
    if (link.remaining > timerTolerance) return 1;
    const site = safeEntrance(player, survivor);
    if (!site) return 1;
    const revived = wave.spawnEnemy(site.x, site.y, link.other.kind);
    linkPackages(survivor, revived);
    break;
  }
  return 0;
}

function safeEntrance(
  player: Player,
  target: Enemy,
  origin?: (typeof entrances)[number],
) {
  let best: (typeof entrances)[number] | undefined;
  let nearest = Infinity;
  for (const entry of entrances) {
    if (
      entry === origin ||
      Math.hypot(entry.x - player.x, entry.y - player.y) < minimumDistance
    )
      continue;
    const distance = Math.hypot(entry.x - target.x, entry.y - target.y);
    if (distance >= minimumDistance && distance < nearest) {
      nearest = distance;
      best = entry;
    }
  }
  return best;
}

function sendRepairs(wave: Wave, player: Player, limit: number) {
  for (const [bundle, origin] of wave.repairs) {
    if (!bundle.health) {
      wave.repairs.delete(bundle);
      continue;
    }
    if (!bundle.opened || wave.enemies.length >= limit) continue;
    const best = safeEntrance(player, bundle, origin);
    if (!best) continue;
    wave.spawnEnemy(best.x, best.y, 'polyfill');
    wave.repairs.delete(bundle);
    if (wave.introduction === 'polyfill') wave.delay = introductionInterval;
  }
}

export function updateWave(wave: Wave, player: Player, seconds: number) {
  wave.delay = Math.max(0, wave.delay - seconds);
  // Reserve the missing instance's place while its timer runs.
  const reserved = updateDual(wave, player, seconds);
  const limit = activeLimit(wave.number) - reserved;
  if (wave.repairs.size) {
    sendRepairs(wave, player, limit);
    // Keep the opening encounter clear until the first repair or a lethal hit.
    if (wave.repairs.size && !wave.seen.has('polyfill')) return;
  }
  const group = wave.plan[wave.plan.length - wave.pending];
  if (wave.seen.has('hallucination')) {
    const space = limit - (wave.pending ? groupSize(group) : 0);
    updateHallucination(wave, player, seconds, space);
  }
  if (!wave.pending || wave.delay > timerTolerance) return;
  if (wave.enemies.length + groupSize(group) > limit) return;
  if (spawn(wave, player, group)) {
    wave.pending--;
    const opening = wave.pending === wave.plan.length - 1;
    wave.delay =
      opening && wave.introduction
        ? introductionInterval
        : spawnInterval(wave.number);
  }
}
