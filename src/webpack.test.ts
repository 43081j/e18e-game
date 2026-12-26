import { expect, test } from 'vitest';
import { catalogue } from './loadout.ts';
import { createPlayer } from './player.ts';
import { createEnemy } from './enemy.ts';
import { createWeapon, updateWeapon } from './weapon.ts';

function launcher() {
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'Webpack Launcher')!;
  return weapon;
}

test.each([30, 60, 144])(
  'a tap charges one bundle and aims at launch at %i fps',
  (fps) => {
    const player = createPlayer();
    const weapon = launcher();
    updateWeapon(weapon, player, true, 0);
    for (let i = 1; i < fps / 2; i++)
      updateWeapon(weapon, player, false, 1 / fps);
    expect(weapon.shots).toHaveLength(0);
    player.facing = { x: 1, y: 0 };
    updateWeapon(weapon, player, false, 1 / fps);
    expect(weapon.shots[0]).toMatchObject({ active: true, dx: 1, dy: 0 });
    for (let i = 0; i < fps; i++) updateWeapon(weapon, player, false, 1 / fps);
    expect(weapon.shots).toHaveLength(1);
  },
);

test.each([30, 60, 144])(
  'held fire launches one bundle per second at %i fps',
  (fps) => {
    const player = createPlayer();
    player.x = 60;
    player.facing = { x: 1, y: 0 };
    const weapon = launcher();
    for (let i = 0; i < 2 * fps; i++)
      updateWeapon(weapon, player, true, 1 / fps);
    expect(weapon.shots).toHaveLength(2);
    expect(weapon.shots[0].x - weapon.shots[1].x).toBeCloseTo(120);
  },
);

test('a bundle damages a cluster once and respects cover', () => {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const weapon = launcher();
  const direct = createEnemy(244, 122);
  direct.health = 6;
  const shielded = createEnemy(265, 122);
  const far = createEnemy(232, 164);
  const enemies = [direct, createEnemy(240, 145), shielded, far];
  const walls = [{ left: 247, right: 263, top: 100, bottom: 140 }];
  for (let i = 0; i < 16; i++)
    updateWeapon(weapon, player, true, 0.05, undefined, enemies, walls);
  expect(direct.health).toBe(3);
  expect(enemies).toEqual([direct, shielded, far]);
  expect(weapon.shots[0].impactTime).toBeGreaterThan(0);
  for (let i = 0; i < 6; i++)
    updateWeapon(weapon, player, false, 0.05, undefined, enemies, walls);
  expect(weapon.shots[0].impactTime).toBe(0);
  expect(direct.health).toBe(3);
});

test('rockets burst against the inside of a wall even at the muzzle', () => {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const weapon = launcher();
  const enemies = [createEnemy(192, 150), createEnemy(225, 122)];
  const walls = [{ left: 202, right: 218, top: 105, bottom: 140 }];
  for (let i = 0; i < 10; i++)
    updateWeapon(weapon, player, true, 0.05, undefined, enemies, walls);
  expect(enemies).toHaveLength(1);
  expect(enemies[0].x).toBe(225);
  expect(weapon.shots[0].x).toBe(197);
});

test('bundles detonate at room edges', () => {
  const player = createPlayer();
  const weapon = launcher();
  for (let i = 0; i < 21; i++) updateWeapon(weapon, player, true, 0.05);
  expect(weapon.shots[0].active).toBe(false);
  expect(weapon.shots[0].impactTime).toBeGreaterThan(0);
});
