import { expect, test } from 'vitest';
import { createEnemy, findContact, moveEnemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { catalogue, createLoadout } from './loadout.ts';
import { createWeapon, updateWeapon } from './weapon.ts';
import { createWave, nextWave, updateWave } from './waves.ts';
import { createRoutes, updateRoutes, wallHit } from './walls.ts';
import { useE18e } from './e18e.ts';
import { splitBundles } from './bundle.ts';

test('wave four introduces one Bundle', () => {
  const wave = createWave();
  const player = createPlayer();
  for (let n = 1; n <= 4; n++) {
    while (wave.pending) updateWave(wave, player, 1);
    expect(
      wave.enemies.filter((enemy) => enemy.kind === 'bundle'),
    ).toHaveLength(n === 4 ? 1 : 0);
    wave.enemies.length = 0;
    nextWave(wave, player);
  }
});

test('a Bundle opens once at half health and releases the rest when destroyed', () => {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const weapon = createWeapon();
  const wave = createWave();
  wave.pending = 0;
  const bundle = createEnemy(player.x + 22, player.y + 2, 'bundle');
  wave.enemies.push(bundle);
  for (let hit = 1; hit <= 8; hit++) {
    updateWeapon(
      weapon,
      player,
      true,
      hit === 1 ? 0 : 0.2,
      bundle,
      wave.enemies,
    );
    expect(bundle.health).toBe(8 - hit);
    expect(bundle.opened).toBe(hit >= 4);
    expect(wave.enemies).toHaveLength(hit < 4 ? 1 : hit === 8 ? 4 : 3);
    expect(wave.cleared).toBe(false);
  }
  expect(weapon.kills).toEqual([bundle]);
  for (const enemy of wave.enemies)
    expect(enemy).toMatchObject({ kind: 'dependency', health: 3 });
  expect(findContact(wave.enemies, player)).toBeUndefined();
});

test('Webpack Launcher can cross half health without damaging the newly released pair', () => {
  const weapon = createWeapon();
  weapon.gun = catalogue.find((g) => g.name === 'Webpack Launcher')!;
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const bundle = createEnemy(238, 122, 'bundle');
  bundle.health = 5;
  const enemies = [bundle];
  for (let i = 0; i < 16; i++)
    updateWeapon(weapon, player, true, 0.05, bundle, enemies);
  expect(enemies.map((enemy) => enemy.health)).toEqual([2, 3, 3]);
});

test('lethal damage crossing both thresholds releases four, but e18e bypasses splitting', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  weapon.gun = { ...catalogue[0], damage: 8 };
  const enemies = [createEnemy(player.x + 4, player.y + 20, 'bundle')];
  updateWeapon(weapon, player, true, 0, undefined, enemies);
  expect(enemies).toHaveLength(4);
  const loadout = createLoadout();
  loadout.item = 'e18e';
  enemies.push(createEnemy(80, 80, 'bundle'));
  useE18e(loadout, enemies, player);
  updateWeapon(weapon, player, false, 0.05, undefined, enemies);
  expect(enemies).toHaveLength(0);
});

test('a trapped Bundle releases dependencies on its side of cover', () => {
  const player = createPlayer();
  player.x = 80;
  player.y = 64;
  const bundle = createEnemy(27, 43, 'bundle');
  bundle.health = 4;
  const walls = [{ left: 38, top: 32, right: 54, bottom: 96 }];
  const enemies = [bundle];
  splitBundles(enemies, [], player, walls);
  expect(enemies).toHaveLength(3);
  for (const child of enemies.slice(1)) {
    expect(child.x).toBeGreaterThanOrEqual(24);
    expect(child.y).toBeGreaterThanOrEqual(40);
    expect(child.x).toBeLessThanOrEqual(30);
    expect(child.y).toBeGreaterThan(bundle.y);
  }
});

test('the larger Bundle navigates cover even when the player hugs a wall', () => {
  const player = createPlayer();
  const walls = [{ left: 200, top: 96, right: 216, bottom: 144 }];
  const routes = createRoutes(walls);
  updateRoutes(routes, player);
  const enemy = createEnemy(270, 120, 'bundle');
  for (let i = 0; i < 180; i++) {
    const before = { ...enemy };
    moveEnemy(enemy, player, 0.05, routes);
    expect(
      wallHit(
        walls,
        before,
        enemy.x - before.x,
        enemy.y - before.y,
        enemy.radius,
      ),
    ).toBe(Infinity);
  }
  expect(findContact([enemy], player)).toBe(enemy);
});
