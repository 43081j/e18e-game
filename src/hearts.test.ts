import { afterEach, expect, test, vi } from 'vitest';
import { createEnemy } from './enemy.ts';
import {
  collectHearts,
  dropHearts,
  updateHearts,
  type Heart,
} from './hearts.ts';
import { catalogue } from './loadout.ts';
import { createPlayer, maxHealth } from './player.ts';
import { createWeapon, updateWeapon } from './weapon.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

test('each kill rolls independently below full health, including a piercing multi-kill', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'esBeam')!;
  const enemies = [createEnemy(196, 155), createEnemy(196, 185)];
  for (const enemy of enemies) enemy.health = 1;
  updateWeapon(weapon, player, true, 0, undefined, enemies);
  expect(weapon.kills).toHaveLength(2);
  const hearts: Heart[] = [];
  const random = vi
    .spyOn(Math, 'random')
    .mockReturnValueOnce(0.049)
    .mockReturnValueOnce(0.05);
  dropHearts(hearts, weapon.kills, player);
  expect(random).not.toHaveBeenCalled();
  player.health--;
  dropHearts(hearts, weapon.kills, player);
  expect(random).toHaveBeenCalledTimes(2);
  expect(hearts).toEqual([
    { x: weapon.kills[0].x, y: weapon.kills[0].y, remaining: 8 },
  ]);
  updateWeapon(weapon, player, false, 0.05, undefined, enemies);
  expect(weapon.kills).toHaveLength(0);
});

test('touching a heart restores one HP and saves excess drops for later', () => {
  const player = createPlayer();
  player.health--;
  const hearts = [
    { x: player.x + 10, y: player.y, remaining: 8 },
    { x: player.x, y: player.y, remaining: 8 },
  ];
  updateHearts(hearts, player, 0.05);
  expect(player.health).toBe(maxHealth);
  expect(hearts).toHaveLength(1);
  player.health -= 2;
  updateHearts(hearts, player, 0.05);
  expect(player.health).toBe(maxHealth - 1);
  expect(hearts).toHaveLength(0);
});

test('expired drops cannot heal and wave clear collects remaining drops up to the cap', () => {
  const player = createPlayer();
  player.health -= 2;
  const hearts = [{ x: 50, y: 50, remaining: 8 }];
  updateHearts(hearts, player, 7.5);
  expect(hearts).toHaveLength(1);
  updateHearts(hearts, player, 0.5);
  expect(hearts).toHaveLength(0);
  expect(player.health).toBe(maxHealth - 2);
  for (let i = 0; i < 3; i++) hearts.push({ x: 50, y: 50, remaining: 0.1 });
  collectHearts(hearts, player, 1);
  expect(player.health).toBe(maxHealth);
  expect(hearts).toHaveLength(0);
});

test.each([5, 10, 15, 20, 25])(
  'clearing boss wave %i restores one heart up to full health',
  (wave) => {
    const player = createPlayer();
    player.health -= 2;
    collectHearts([], player, wave);
    expect(player.health).toBe(maxHealth - 1);
    player.health = maxHealth;
    collectHearts([], player, wave);
    expect(player.health).toBe(maxHealth);
  },
);

test('only regular enemies roll drops, independently of the boss reward', () => {
  const player = createPlayer();
  player.health = 1;
  const hearts: Heart[] = [];
  vi.spyOn(Math, 'random').mockReturnValue(0);
  dropHearts(hearts, [createEnemy(40, 50, 'node'), createEnemy()], player);
  expect(hearts).toHaveLength(1);
  collectHearts(hearts, player, 10);
  expect(player.health).toBe(3);
  collectHearts([], player, 11);
  expect(player.health).toBe(3);
});
