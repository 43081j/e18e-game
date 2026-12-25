import { expect, test } from 'vitest';
import { createPlayer } from './player.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import { catalogue } from './loadout.ts';
import { createWeapon, updateWeapon } from './weapon.ts';
import type { Wall } from './walls.ts';

function shoot(enemies: Enemy[], walls?: Wall[]) {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'Web Standards')!;
  for (let i = 0; i < 3; i++)
    updateWeapon(weapon, player, i === 0, 0.05, undefined, enemies, walls);
  return weapon;
}

test('Web Standards links the nearest four distinct enemies, even through a kill', () => {
  const first = createEnemy(240, 122);
  const second = createEnemy(240, 82);
  second.health = 1;
  const third = createEnemy(180, 82);
  const fourth = createEnemy(120, 82);
  const extra = createEnemy(100, 82);
  const enemies = [extra, fourth, third, second, first];
  const weapon = shoot(enemies);
  expect(weapon.shots[0].links).toEqual([first, second, third, fourth]);
  expect(enemies.map((enemy) => enemy.health)).toEqual([3, 2, 2, 2]);
});

test('links skip closer enemies behind walls and stop at the range limit', () => {
  const first = createEnemy(240, 122);
  const blocked = createEnemy(278, 122);
  const visible = createEnemy(240, 58);
  const far = createEnemy(175, 58);
  const enemies = [first, blocked, visible, far];
  shoot(enemies, [{ left: 250, right: 266, top: 40, bottom: 160 }]);
  expect(enemies.map((enemy) => enemy.health)).toEqual([2, 3, 2, 3]);
});

test('a reused shot can link the same enemies again', () => {
  const enemies = [createEnemy(240, 122), createEnemy(240, 92)];
  const weapon = shoot(enemies);
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  for (let i = 0; i < 5; i++) updateWeapon(weapon, player, false, 0.05);
  for (let i = 0; i < 3; i++)
    updateWeapon(weapon, player, i === 0, 0.05, undefined, enemies);
  expect(weapon.shots).toHaveLength(1);
  expect(enemies.map((enemy) => enemy.health)).toEqual([1, 1]);
});
