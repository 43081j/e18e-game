import { expect, test } from 'vitest';
import { createPlayer, movePlayer } from './player.ts';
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
