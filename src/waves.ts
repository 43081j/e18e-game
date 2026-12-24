import { createEnemy, type Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';

const intermission = 2;
const spawnInterval = 0.8;
const minimumDistance = 80;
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
    pending: 1,
    delay: 0,
    cleared: false,
    entrance: 0,
    enemies: [] as Enemy[],
  };
}

type Wave = ReturnType<typeof createWave>;

function spawn(wave: Wave, player: Player) {
  for (let i = 0; i < entrances.length; i++) {
    const { x, y } = entrances[wave.entrance];
    wave.entrance = (wave.entrance + 1) % entrances.length;
    if (Math.hypot(x - player.x, y - player.y) < minimumDistance) continue;
    wave.enemies.push(createEnemy(x, y));
    wave.pending--;
    wave.delay = spawnInterval;
    return;
  }
}

export function updateWave(wave: Wave, player: Player, seconds: number) {
  if (!wave.cleared && wave.pending === 0) {
    if (wave.enemies.length > 0) return;
    wave.cleared = true;
    wave.delay = intermission;
    return;
  }

  wave.delay -= seconds;
  if (wave.delay > 0) return;
  if (wave.cleared) {
    wave.number++;
    wave.pending = wave.number;
    wave.cleared = false;
  }
  spawn(wave, player);
}
