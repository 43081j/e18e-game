import { expect, test } from 'vitest';
import { createPlayer, movePlayer } from './player.ts';
import { selectTarget } from './targeting.ts';

test('chooses the closest eligible target by distance, ignoring enemies behind and to the side', () => {
  const player = createPlayer();
  const near = { x: player.x, y: player.y + 30 };
  const far = { x: player.x + 24, y: player.y + 25 };
  const behind = { x: player.x, y: player.y - 5 };
  const outside = { x: player.x + 11, y: player.y + 10 };
  expect(selectTarget(player, [far, behind, near, outside])).toBe(near);
  expect(selectTarget(player, [behind, outside, player])).toBeUndefined();
});

test('includes both edges of the cone after stopping on a diagonal', () => {
  const player = createPlayer();
  movePlayer(player, new Set(['KeyW', 'KeyA']), 0.05);
  movePlayer(player, new Set(), 0.05);
  const left = { x: player.x - 30, y: player.y };
  const up = { x: player.x, y: player.y - 30 };
  expect(selectTarget(player, [left])).toBe(left);
  expect(selectTarget(player, [up])).toBe(up);
  expect(selectTarget(player, [{ x: up.x + 1, y: up.y }])).toBeUndefined();
});

test('low-health targeting prefers wounded dependencies, then distance, then insertion order', () => {
  const player = createPlayer();
  const near = { x: 192, y: 140, health: 3 };
  const far = { x: 162, y: 180, health: 2 };
  const other = { x: 222, y: 180, health: 2 };
  const targets = [near, far, other];
  expect(selectTarget(player, targets)).toBe(near);
  expect(selectTarget(player, targets, [], true)).toBe(far);
  near.health = 2;
  expect(selectTarget(player, targets, [], true)).toBe(near);
});

test('a weaker enemy behind cover or outside the cone is ignored', () => {
  const player = createPlayer();
  const visible = { x: 232, y: 170, health: 3 };
  const blocked = { x: 192, y: 184, health: 1 };
  const behind = { x: 192, y: 95, health: 1 };
  const walls = [{ left: 184, right: 200, top: 148, bottom: 164 }];
  expect(selectTarget(player, [blocked, behind, visible], walls, true)).toBe(
    visible,
  );
});
