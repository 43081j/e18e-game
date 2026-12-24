import { expect, test } from 'vitest';
import { createEnemy } from './enemy.ts';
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

test('three muzzle hits remove the enemy and consume each shot', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  const enemy = { ...createEnemy(), x: player.x, y: player.y + 15 };
  const enemies = [enemy];
  for (let remaining = 2; remaining >= 0; remaining--) {
    updateWeapon(weapon, player, true, 0, enemy, enemies);
    expect(enemy.health).toBe(remaining);
    expect(weapon.shots[0].active).toBe(false);
    expect(enemies.length).toBe(remaining ? 1 : 0);
    updateWeapon(weapon, player, false, 0.21, undefined, enemies);
  }
});

test('a fast shot hits the first body along its path and preserves survivor order', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  updateWeapon(weapon, player, true, 0);
  const { x, y } = weapon.shots[0];
  const far = { ...createEnemy(), x, y: y + 32 };
  const near = { ...createEnemy(), x, y: y + 15, health: 1 };
  const miss = { ...createEnemy(), x: x + 10, y: y + 10 };
  const enemies = [far, near, miss];
  updateWeapon(weapon, player, false, 0.2, undefined, enemies);
  expect(enemies).toEqual([far, miss]);
  expect(weapon.shots[0].active).toBe(false);
  expect(far.health).toBe(3);
  expect(miss.health).toBe(3);
});
