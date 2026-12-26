import { expect, test } from 'vitest';
import { splitBundles } from './bundle.ts';
import { damageEnemy, type Enemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { updatePolyfills } from './polyfill.ts';
import { createRoutes, updateRoutes, wallHit } from './walls.ts';
import { createWave, updateWave } from './waves.ts';

function encounter() {
  const player = createPlayer();
  const wave = createWave(8);
  updateRoutes(wave.routes, player);
  updateWave(wave, player, 0);
  const bundle = wave.enemies[0];
  function hit(damage: number) {
    const kills: Enemy[] = [];
    damageEnemy(wave.enemies, wave.enemies.indexOf(bundle), { damage }, kills);
    splitBundles(wave.enemies, kills, player, wave.routes.walls);
    updateWave(wave, player, 0);
  }
  return { player, wave, bundle, hit };
}

test('wave eight starts with a full Bundle and calls one Polyfill on splitting', () => {
  const { wave, bundle, player, hit } = encounter();
  expect(wave.enemies).toEqual([bundle]);
  expect(bundle.kind).toBe('bundle');
  expect(bundle.health).toBe(bundle.maxHealth);
  expect(wave.introduction).toBeUndefined();
  hit(3);
  updateWave(wave, player, 3);
  expect(wave.enemies).toEqual([bundle]);
  hit(1);
  expect(bundle.opened).toBe(true);
  expect(wave.introduction).toBe('polyfill');
  expect(wave.delay).toBe(1.6);
  const patch = wave.enemies.find((e) => e.kind === 'polyfill')!;
  expect(
    Math.hypot(patch.x - bundle.x, patch.y - bundle.y),
  ).toBeGreaterThanOrEqual(80);
  expect(
    Math.hypot(patch.x - player.x, patch.y - player.y),
  ).toBeGreaterThanOrEqual(80);
  for (let i = 0; i < 300; i++) updatePolyfills(wave, 1 / 60);
  expect(bundle.health).toBe(bundle.maxHealth);
  expect(wave.enemies).not.toContain(patch);
  hit(4);
  expect(wave.enemies.some((e) => e.kind === 'polyfill')).toBe(false);
});

test('destroying a Bundle in one hit skips its repair', () => {
  const { wave, bundle, hit } = encounter();
  hit(bundle.maxHealth);
  expect(wave.enemies.every((e) => e.kind === 'dependency')).toBe(true);
  expect(wave.introduction).toBeUndefined();
  expect(wave.repairs.size).toBe(0);
});

test('a deferred repair can arrive after the final scheduled spawn', () => {
  const { wave, player, hit } = encounter();
  wave.pending = 0;
  wave.spawnEnemy(40, 70, 'dependency');
  wave.spawnEnemy(60, 70, 'dependency');
  hit(5);
  expect(wave.enemies).toHaveLength(5);
  expect(wave.introduction).not.toBe('polyfill');
  damageEnemy(wave.enemies, 1, { damage: 3 }, []);
  updateWave(wave, player, 0);
  expect(wave.enemies.filter((e) => e.kind === 'polyfill')).toHaveLength(1);
});

test('shooting a Polyfill stops the repair', () => {
  const { wave, bundle, hit } = encounter();
  hit(4);
  const index = wave.enemies.findIndex((e) => e.kind === 'polyfill');
  damageEnemy(wave.enemies, index, { damage: 2 }, []);
  updatePolyfills(wave, 5);
  expect(bundle.health).toBe(4);
});

test('a Polyfill retargets another wounded package and never blocks a clear', () => {
  const { wave, hit } = encounter();
  hit(4);
  const patch = wave.enemies.find((e) => e.kind === 'polyfill')!;
  const other = wave.spawnEnemy(patch.x, patch.y + 20, 'dependency');
  other.health = 1;
  hit(10);
  updatePolyfills(wave, 0.2);
  expect(other.health).toBe(other.maxHealth);
  expect(other.healed).toBeGreaterThan(0);
  wave.enemies.length = 0;
  wave.spawnEnemy(40, 50, 'polyfill');
  wave.pending = 0;
  updatePolyfills(wave, 0);
  expect(wave.cleared).toBe(true);
});

test('Polyfills travel around cover without changing the player route', () => {
  const wave = createWave();
  wave.routes = createRoutes([{ left: 140, right: 156, top: 80, bottom: 128 }]);
  const player = createPlayer();
  updateRoutes(wave.routes, player);
  const patch = wave.spawnEnemy(100, 100, 'polyfill');
  const target = wave.spawnEnemy(180, 100, 'dependency');
  target.health = 1;
  for (let i = 0; i < 240 && wave.enemies.includes(patch); i++) {
    const { x, y } = patch;
    updatePolyfills(wave, 1 / 60);
    expect(
      wallHit(
        wave.routes.walls,
        { x, y },
        patch.x - x,
        patch.y - y,
        patch.radius,
      ),
    ).toBe(Infinity);
  }
  expect(target.health).toBe(target.maxHealth);
  expect(wave.routes.goal).toEqual({ x: player.x, y: player.y });
});
