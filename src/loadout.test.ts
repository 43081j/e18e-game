import { expect, test } from 'vitest';
import {
  createLoadout,
  catalogue,
  equip,
  purchase,
  rollOffers,
  slowdown,
} from './loadout.ts';
import { createWeapon, updateWeapon } from './weapon.ts';
import { createPlayer } from './player.ts';
import { createEnemy } from './enemy.ts';

test('offers are unique and exclude owned weapons', () => {
  const loadout = createLoadout();
  rollOffers(loadout);
  expect(new Set(loadout.offers).size).toBe(3);
  const gun = loadout.offers[0];
  expect(purchase(loadout, gun, gun.price - 1)).toBe(false);
  expect(purchase(loadout, gun, gun.price)).toBe(true);
  expect(purchase(loadout, gun, 999)).toBe(false);
  expect(loadout.spent).toBe(gun.price);
  expect(loadout.slots[1]).toBe(gun);
  rollOffers(loadout);
  expect(loadout.offers).not.toContain(gun);
  expect(loadout.offers).not.toContain(catalogue[0]);
});

test('multiple purchases share a budget and previously owned guns can swap slots', () => {
  const loadout = createLoadout();
  rollOffers(loadout);
  const [first, second] = loadout.offers;
  const total = first.price + second.price;
  purchase(loadout, first, total);
  expect(purchase(loadout, second, total - 1)).toBe(false);
  expect(purchase(loadout, second, total)).toBe(true);
  expect(loadout.spent).toBe(total);
  expect(loadout.slots).toEqual([catalogue[0], second]);
  equip(loadout, 0, first);
  equip(loadout, 1, first);
  expect(loadout.slots).toEqual([second, first]);
  expect(loadout.active).toBe(1);
  expect(createLoadout().owned).toEqual([catalogue[0]]);
});

test('a shot keeps its damage and speed after switching weapons', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  const launcher = catalogue.find((gun) => gun.name === 'Webpack')!;
  if (launcher.speed === 'instant') throw new Error('Expected a projectile');
  weapon.gun = launcher;
  expect(slowdown(launcher)).toBeGreaterThan(slowdown(catalogue[0]));
  updateWeapon(weapon, player, true, 0);
  for (let i = 0; i < 10; i++) updateWeapon(weapon, player, false, 0.05);
  const shot = weapon.shots[0];
  const start = shot.y;
  weapon.gun = catalogue[0];
  updateWeapon(weapon, player, true, 0.05);
  expect(shot.y - start).toBeCloseTo(launcher.speed * 0.05);
  const enemies = [createEnemy(shot.x, shot.y + 12)];
  updateWeapon(weapon, player, true, 0.05, undefined, enemies);
  expect(enemies).toHaveLength(0);
  expect(weapon.shots).toHaveLength(1);
});
