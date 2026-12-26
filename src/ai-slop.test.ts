import { expect, test } from 'vitest';
import { fireSlop } from './ai-slop.ts';
import { createEnemy, moveEnemy } from './enemy.ts';
import { updateEnemyShots, type EnemyShot } from './enemy-shots.ts';
import { createPlayer, updateHealth } from './player.ts';
import { createWave, nextWave, updateWave } from './waves.ts';
import { createRoutes, updateRoutes, wallHit } from './walls.ts';
import { createWeapon, updateWeapon } from './weapon.ts';
import { catalogue } from './loadout.ts';

test('wave seven opens with two fresh AI Slops on opposite sides, followed by a swarm', () => {
  const wave = createWave();
  const player = createPlayer();
  for (let n = 1; n < 7; n++) {
    while (wave.pending) {
      updateWave(wave, player, 1);
      expect(wave.enemies.some((e) => e.slop)).toBe(false);
      wave.enemies.length = 0;
    }
    nextWave(wave, player);
  }
  updateWave(wave, player, 0);
  expect(wave.enemies).toHaveLength(2);
  const [a, b] = wave.enemies;
  expect(a.slop?.stage).toBe(0);
  expect(b.slop?.stage).toBe(0);
  expect(a.x).toBeLessThan(player.x);
  expect(b.x).toBeGreaterThan(player.x);
  expect(a.y).not.toBe(b.y);
  updateWave(wave, player, 1.6);
  expect(wave.enemies.slice(2).map((e) => e.kind)).toEqual(
    Array(3).fill('microdependency'),
  );
  updateWave(wave, player, 1);
  expect(wave.pending).toBe(3);
  wave.enemies.pop();
  updateWave(wave, player, 0);
  expect(wave.enemies[4].kind).toBe('dependency');
  expect(wave.pending).toBe(2);
});

test.each([30, 60, 144])(
  'growth preserves damage every five seconds and caps at stage four at %i fps',
  (fps) => {
    const player = createPlayer();
    const enemy = createEnemy(245, 120, 'ai-slop');
    enemy.health--;
    for (let stage = 1; stage <= 3; stage++) {
      for (let i = 1; i < 5 * fps; i++) moveEnemy(enemy, player, 1 / fps);
      expect(enemy.health).toBe(2 * stage - 1);
      moveEnemy(enemy, player, 1 / fps);
      expect(enemy.health).toBe(2 * stage + 1);
      expect(enemy.slop?.stage).toBe(stage);
    }
    player.x = 30;
    moveEnemy(enemy, player, 10);
    expect(enemy).toMatchObject({ x: 245, y: 120, health: 7, radius: 15 });
  },
);

test('growth clears cover and keeps firing distance when the player hugs a wall', () => {
  const walls = [{ left: 80, right: 96, top: 96, bottom: 144 }];
  const player = createPlayer();
  player.x = 104;
  const routes = createRoutes(walls);
  updateRoutes(routes, player);
  const enemy = createEnemy(190, 120, 'ai-slop');
  moveEnemy(enemy, player, 10, routes);
  expect(enemy.x).toBe(190);
  enemy.x = 108;
  moveEnemy(enemy, player, 5, routes);
  expect(wallHit(walls, enemy, 0, 0, enemy.radius)).toBe(Infinity);
  expect(enemy.x).toBe(111);
});

test.each([1, 3, 5, 12])(
  'stage attack fires %i shots with one aimed at the player',
  (count) => {
    const player = createPlayer();
    const enemy = createEnemy(130, 120, 'ai-slop');
    const stage = [1, 3, 5, 12].indexOf(count);
    moveEnemy(enemy, player, stage * 5);
    const shots: EnemyShot[] = [];
    fireSlop(enemy, enemy.slop!, player, shots, 1.59);
    expect(shots).toHaveLength(0);
    fireSlop(enemy, enemy.slop!, player, shots, 0.01);
    expect(shots).toHaveLength(count);
    expect(shots.some((shot) => shot.dx === 1 && shot.dy === 0)).toBe(true);
    expect(shots.every((shot) => shot.radius === 2 + stage)).toBe(true);
    expect(shots.some((shot) => shot.dx < 0)).toBe(count === 12);
  },
);

test('walls stop enemy shots and simultaneous hits cost one heart with knockback', () => {
  const player = createPlayer();
  const shot = { x: 140, y: 120, dx: 1, dy: 0, radius: 2 };
  const shots = [shot];
  expect(
    updateEnemyShots(shots, player, 1, [
      { left: 160, right: 176, top: 90, bottom: 144 },
    ]),
  ).toBeUndefined();
  expect(shots).toHaveLength(0);
  shots.push(shot, { ...shot });
  updateHealth(player, updateEnemyShots(shots, player, 1, []), 1);
  expect(shots).toHaveLength(0);
  expect(player.health).toBe(4);
  expect(player.knockback.x).toBe(1);
  shots.push({ ...shot, x: 180 });
  updateHealth(player, updateEnemyShots(shots, player, 0.05, []), 0.05);
  expect(player.health).toBe(4);
  expect(shots).toHaveLength(0);
});

test('Knip Rifle can immediately execute a fresh AI Slop', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  weapon.gun = catalogue.find((g) => g.name === 'Knip Rifle')!;
  const enemies = [createEnemy(196, 150, 'ai-slop')];
  updateWeapon(weapon, player, true, 0, enemies[0], enemies);
  updateWeapon(weapon, player, false, 0.05, undefined, enemies);
  expect(enemies).toHaveLength(0);
});
