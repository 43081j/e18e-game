import { expect, test } from 'vitest';
import { createPlayer, movePlayer } from './player.ts';
import { createWeapon, updateWeapon } from './weapon.ts';

test('shots follow the last facing direction and keep it after a turn', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  movePlayer(player, new Set(['KeyD', 'KeyW']), 0.05);
  movePlayer(player, new Set(), 0.05);
  updateWeapon(weapon, player, true, 0.01);
  const shot = weapon.shots[0];
  const { x, y } = shot;
  movePlayer(player, new Set(['KeyS']), 0.05);
  updateWeapon(weapon, player, false, 0.05);
  expect(shot.x).toBeGreaterThan(x);
  expect(shot.x - x).toBeCloseTo(y - shot.y);
});

test.each([30, 60, 144])('held fire maintains its rate at %i fps', (fps) => {
  const player = createPlayer();
  player.x = 32;
  player.facing = { x: 1, y: 0 };
  const weapon = createWeapon();
  for (let i = 0; i < fps; i++) updateWeapon(weapon, player, true, 1 / fps);
  expect(weapon.shots).toHaveLength(5);
  for (const shot of weapon.shots) expect(shot.active).toBe(true);
});

test('tapping respects cooldown and expired shots are reused', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  updateWeapon(weapon, player, true, 0.01);
  const shot = weapon.shots[0];
  updateWeapon(weapon, player, false, 0.01);
  updateWeapon(weapon, player, true, 0.01);
  expect(weapon.shots).toHaveLength(1);
  for (let i = 0; i < 10; i++) updateWeapon(weapon, player, false, 0.05);
  expect(shot.active).toBe(false);
  updateWeapon(weapon, player, true, 0.01);
  expect(weapon.shots[0]).toBe(shot);
  expect(shot.active).toBe(true);
});
