import { expect, test } from 'vitest';
import { createPlayer, movePlayer } from './player.ts';
import { nearestTarget } from './targeting.ts';

test('chooses the closest eligible target by distance, ignoring enemies behind and to the side', () => {
  const player = createPlayer();
  const near = { x: player.x, y: player.y + 30 };
  const far = { x: player.x + 24, y: player.y + 25 };
  const behind = { x: player.x, y: player.y - 5 };
  const outside = { x: player.x + 11, y: player.y + 10 };
  expect(nearestTarget(player, [far, behind, near, outside])).toBe(near);
  expect(nearestTarget(player, [behind, outside, player])).toBeUndefined();
});

test('includes both edges of the cone after stopping on a diagonal', () => {
  const player = createPlayer();
  movePlayer(player, new Set(['KeyW', 'KeyA']), 0.05);
  movePlayer(player, new Set(), 0.05);
  const left = { x: player.x - 30, y: player.y };
  const up = { x: player.x, y: player.y - 30 };
  expect(nearestTarget(player, [left])).toBe(left);
  expect(nearestTarget(player, [up])).toBe(up);
  expect(nearestTarget(player, [{ x: up.x + 1, y: up.y }])).toBeUndefined();
});
