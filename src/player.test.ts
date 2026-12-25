import { expect, test } from 'vitest';
import { createEnemy, findContact } from './enemy.ts';
import { updateEnemyShots } from './enemy-shots.ts';
import {
  createPlayer,
  movePlayer,
  updateHealth,
  startDash,
  dashCooldown,
} from './player.ts';
import { floor } from './room.ts';

test('diagonal movement covers the same distance as straight movement', () => {
  const start = createPlayer();
  const straight = createPlayer();
  const diagonal = createPlayer();
  movePlayer(straight, new Set(['ArrowRight']), 0.5);
  movePlayer(diagonal, new Set(['KeyD', 'KeyW']), 0.5);
  expect(Math.hypot(diagonal.x - start.x, diagonal.y - start.y)).toBeCloseTo(
    straight.x - start.x,
  );
});

test('releasing the keys preserves position and facing', () => {
  const player = createPlayer();
  movePlayer(player, new Set(['KeyA']), 0.1);
  const x = player.x;
  movePlayer(player, new Set(), 0.1);
  expect(player.x).toBe(x);
  expect(player.facing).toEqual({ x: -1, y: 0 });
});

test('walls stop movement while allowing sliding', () => {
  const player = createPlayer();
  movePlayer(player, new Set(['ArrowUp']), 2);
  expect(player.y).toBe(floor.top + 9);
  const x = player.x;
  movePlayer(player, new Set(['ArrowUp', 'ArrowLeft']), 0.1);
  expect(player.y).toBe(floor.top + 9);
  expect(player.x).toBeLessThan(x);
});

test('sustained contact takes one heart per second and stops at zero', () => {
  const player = createPlayer();
  const source = { x: player.x - 15, y: player.y };
  updateHealth(player, source, 0);
  expect(player.health).toBe(4);
  updateHealth(player, source, 0.75);
  expect(player.health).toBe(4);
  updateHealth(player, source, 0.25);
  expect(player.health).toBe(3);
  for (let i = 0; i < 5; i++) updateHealth(player, source, 1);
  expect(player.health).toBe(0);
});

test('immunity expires away from enemies without taking another hit', () => {
  const player = createPlayer();
  const source = { x: player.x - 15, y: player.y };
  updateHealth(player, source, 0);
  updateHealth(player, undefined, 1);
  expect(player.health).toBe(4);
  expect(player.immunity).toBe(0);
});

test.each([30, 60, 144])(
  'a hit nudges the player once without turning them at %i fps',
  (fps) => {
    const player = createPlayer();
    const { x, y } = player;
    const source = { x: x + 9, y: y - 12 };
    updateHealth(player, source, 0);
    const keys = new Set<string>();
    for (let i = 0; i < fps / 2; i++) {
      movePlayer(player, keys, 1 / fps);
      updateHealth(player, source, 1 / fps);
    }
    expect(player.x).toBeCloseTo(x - 4.8);
    expect(player.y).toBeCloseTo(y + 6.4);
    expect(player.facing).toEqual({ x: 0, y: 1 });
    expect(player.stride).toBe(0);
  },
);

test('knockback respects walls while the player keeps moving', () => {
  const player = createPlayer();
  const { x, y } = player;
  const walls = [{ left: x + 10, right: x + 26, top: y - 24, bottom: y + 24 }];
  updateHealth(player, { x: x - 15, y }, 0);
  movePlayer(player, new Set(['KeyW']), 0.12, walls);
  expect(player.x).toBe(x + 2);
  expect(player.y).toBeLessThan(y);
  expect(player.facing).toEqual({ x: 0, y: -1 });
});

test.each([30, 60, 144])(
  'a dash travels 48 pixels in the chosen direction at %i fps',
  (fps) => {
    const player = createPlayer();
    const { x, y } = player;
    startDash(player, new Set(['KeyW', 'KeyD']));
    const idle = new Set<string>();
    for (let i = 0; i < fps / 2; i++)
      movePlayer(player, idle, 1 / fps, [], 0.5);
    expect(player.x - x).toBeCloseTo(48 / Math.SQRT2);
    expect(y - player.y).toBeCloseTo(48 / Math.SQRT2);
    expect(player.dash.trail).toHaveLength(0);
  },
);

test('dash uses the last facing when idle and ignores presses until ready', () => {
  const player = createPlayer();
  const idle = new Set<string>();
  movePlayer(player, new Set(['ArrowLeft']), 0.1);
  const { x } = player;
  startDash(player, idle);
  movePlayer(player, idle, 0.25);
  startDash(player, idle);
  movePlayer(player, idle, dashCooldown - 0.25);
  expect(player.x).toBeCloseTo(x - 48);
  startDash(player, idle);
  movePlayer(player, idle, 0.25);
  expect(player.x).toBeCloseTo(x - 96);
});

test('dash passes through enemies and dodges shots until landing', () => {
  const player = createPlayer();
  const { x, y, health } = player;
  const enemy = createEnemy(x + 24, y);
  const idle = new Set<string>();
  startDash(player, new Set(['KeyD']));
  movePlayer(player, idle, 0.07);
  const contact = findContact([enemy], player);
  expect(contact).toBe(enemy);
  updateHealth(player, contact, 0.07);
  const hit = updateEnemyShots(
    [{ x: player.x + 10, y, dx: -1, dy: 0, radius: 2 }],
    player,
    0.01,
    [],
  );
  expect(hit).toBeDefined();
  updateHealth(player, hit, 0.01);
  expect(player.health).toBe(health);
  movePlayer(player, idle, 0.08);
  expect(player.x).toBeGreaterThan(enemy.x);
  expect(findContact([enemy], player)).toBeUndefined();
  updateHealth(player, createEnemy(player.x, player.y), 0.08);
  expect(player.health).toBe(health - 1);
});

test('a dash cannot cross cover or the edge of the room', () => {
  const player = createPlayer();
  const { x, y } = player;
  const wall = { left: x + 30, right: x + 46, top: y - 16, bottom: y + 16 };
  startDash(player, new Set(['KeyD']));
  movePlayer(player, new Set(), dashCooldown, [wall]);
  expect(player.x).toBe(wall.left - 8);
  player.x = floor.right - 12;
  startDash(player, new Set());
  movePlayer(player, new Set(), 0.2);
  expect(player.x).toBe(floor.right - 7);
});
