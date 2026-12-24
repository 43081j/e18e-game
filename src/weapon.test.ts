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

test('aims from the muzzle and keeps the original trajectory when the target moves', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  const target = { x: player.x - 30, y: player.y + 60 };
  updateWeapon(weapon, player, true, 0, target);
  const shot = weapon.shots[0];
  const dx = target.x - shot.x;
  const dy = target.y - shot.y;
  const distance = Math.hypot(dx, dy);
  target.x += 60;
  updateWeapon(weapon, player, true, 0.05, target);
  expect(shot.dx).toBeCloseTo(dx / distance);
  expect(shot.dy).toBeCloseTo(dy / distance);
  expect(player.facing).toEqual({ x: 0, y: 1 });
});

test('a target exactly on the muzzle leaves the shot moving straight ahead', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  updateWeapon(weapon, player, true, 0);
  const muzzle = weapon.shots[0];
  const next = createWeapon();
  updateWeapon(next, player, true, 0, muzzle);
  expect(next.shots[0]).toMatchObject({ dx: 0, dy: 1, active: true });
});
