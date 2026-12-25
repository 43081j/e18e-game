import type { EnemyShot } from './enemy-shots.ts';
import type { Heart } from './hearts.ts';
import { createRoutes, nextLayout } from './walls.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';

const startingEnemies = 3;
const spawnInterval = 0.8;
const minimumDistance = 80;
const swarmInterval = 5;
const firstBundleWave = 4;
const firstChainWave = 5;
const firstSlopWave = 6;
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

export function createWave() {
  return {
    number: 1,
    routes: createRoutes(),
    pending: startingEnemies,
    delay: 0,
    get cleared() {
      return this.pending === 0 && this.enemies.length === 0;
    },
    entrance: 0,
    enemies: [] as Enemy[],
    hearts: [] as Heart[],
    shots: [] as EnemyShot[],
  };
}

type Wave = ReturnType<typeof createWave>;

function spawnChain(enemies: Enemy[], x: number, y: number) {
  const direction = x === left ? 1 : -1;
  let ahead: Enemy | undefined;
  for (let i = chainLength - 1; i >= 0; i--) {
    const segment = createEnemy(x + direction * i * linkSpacing, y, 'chain');
    if (ahead) segment.link = { ahead, path: [ahead.x, ahead.y] };
    enemies.push(segment);
    ahead = segment;
  }
}

function spawn(wave: Wave, player: Player) {
  // Count spawn groups, so wave three opens with the first swarm.
  const swarm = wave.pending % swarmInterval === 0;
  const chain = wave.number >= firstChainWave && wave.pending === 7;
  const clearance =
    minimumDistance + (chain ? chainSpan : swarm ? swarmSpacing : 0);
  for (let i = 0; i < entrances.length; i++) {
    const { x, y } = entrances[wave.entrance];
    wave.entrance = (wave.entrance + 1) % entrances.length;
    if (Math.hypot(x - player.x, y - player.y) < clearance) continue;
    if (chain) {
      // The horizontal lanes along the top and bottom are clear of cover.
      if (x === middle) continue;
      spawnChain(wave.enemies, x, y);
    } else if (swarm) {
      const lead = y === top ? swarmSpacing : -swarmSpacing;
      wave.enemies.push(
        createEnemy(x, y + lead, 'microdependency'),
        createEnemy(x - swarmSpacing, y, 'microdependency'),
        createEnemy(x + swarmSpacing, y, 'microdependency'),
      );
    } else if (wave.number >= firstSlopWave && wave.pending === 8) {
      wave.enemies.push(createEnemy(x, y, 'ai-slop'));
    } else if (wave.number >= firstBundleWave && wave.pending === 3) {
      wave.enemies.push(createEnemy(x, y, 'bundle'));
    } else {
      wave.enemies.push(createEnemy(x, y));
    }
    wave.pending--;
    wave.delay = spawnInterval;
    return;
  }
}

export function nextWave(wave: Wave, player: Player) {
  if (!wave.cleared) return;
  wave.routes = createRoutes(nextLayout(wave.routes.walls, player));
  wave.number++;
  wave.pending = startingEnemies + wave.number - 1;
  wave.delay = 0;
}

export function updateWave(wave: Wave, player: Player, seconds: number) {
  if (!wave.pending) return;
  wave.delay -= seconds;
  if (wave.delay <= 0) spawn(wave, player);
}
