import { expect, test } from 'vitest';
import { buyE18e, e18ePrice, useE18e } from './e18e.ts';
import { catalogue, createLoadout, purchase } from './loadout.ts';
import { createPlayer } from './player.ts';
import { createWave, updateWave } from './waves.ts';

test('one e18e charge shares the shop budget and leaves both gun slots intact', () => {
  const loadout = createLoadout();
  const gun = catalogue[1];
  loadout.offers = [gun];
  const saved = gun.price + e18ePrice;
  purchase(loadout, gun, saved);
  expect(buyE18e(loadout, saved - 1)).toBe(false);
  expect(buyE18e(loadout, saved)).toBe(true);
  expect(buyE18e(loadout, saved * 2)).toBe(false);
  expect(loadout.spent).toBe(saved);
  expect(loadout.slots).toEqual([catalogue[0], gun]);
  expect(loadout.active).toBe(1);
});

test('an empty room preserves the charge and later spawns survive the cleanup', () => {
  const player = createPlayer();
  const wave = createWave();
  const loadout = createLoadout();
  buyE18e(loadout, e18ePrice);
  expect(useE18e(loadout, wave.enemies, player)).toBeUndefined();
  expect(loadout.e18e).toBe(true);
  updateWave(wave, player, 0);
  updateWave(wave, player, 0.8);
  const cleanup = useE18e(loadout, wave.enemies, player);
  expect(cleanup?.packages).toHaveLength(2);
  expect(wave.enemies).toHaveLength(0);
  expect(wave.cleared).toBe(false);
  updateWave(wave, player, 0.8);
  expect(useE18e(loadout, wave.enemies, player)).toBeUndefined();
  expect(wave.enemies).toHaveLength(1);
  expect(buyE18e(loadout, 2 * e18ePrice)).toBe(true);
  useE18e(loadout, wave.enemies, player);
  expect(wave.cleared).toBe(true);
});

test('using e18e first leaves only the unspent balance for guns', () => {
  const loadout = createLoadout();
  const gun = catalogue[1];
  loadout.offers = [gun];
  buyE18e(loadout, e18ePrice);
  expect(purchase(loadout, gun, e18ePrice)).toBe(false);
});
