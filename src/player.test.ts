import { expect, test } from 'vitest';
import { createPlayer, movePlayer, updateHealth } from './player.ts';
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
