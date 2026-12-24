import { expect, test } from 'vitest';
import { createEnemy, moveEnemy, touchingPlayer } from './enemy.ts';
import { createPlayer } from './player.ts';

test('pursuit tracks the player at a constant speed in any direction', () => {
  const player = createPlayer();
  const enemy = createEnemy();
  const { x, y } = enemy;
  moveEnemy(enemy, player, 0.5);
  expect(enemy.x).toBeLessThan(x);
  expect(enemy.y).toBeGreaterThan(y);
  expect(Math.hypot(enemy.x - x, enemy.y - y)).toBeCloseTo(18);
  player.x = enemy.x;
  player.y = enemy.y + 60;
  moveEnemy(enemy, player, 0.5);
  expect(enemy.y).toBeCloseTo(player.y - 42);
});

test('pursuit stops at contact without overshooting or jittering', () => {
  const player = createPlayer();
  const enemy = createEnemy();
  enemy.x = player.x + 16;
  enemy.y = player.y;
  moveEnemy(enemy, player, 0.05);
  expect(enemy.x).toBe(player.x + 15);
  const stopped = { ...enemy };
  moveEnemy(enemy, player, 0.05);
  expect(enemy).toEqual(stopped);
});

test('diagonal pursuit reaches contact and moving away breaks it', () => {
  const player = createPlayer();
  const enemy = createEnemy();
  expect(touchingPlayer([enemy], player)).toBe(false);
  moveEnemy(enemy, player, 5);
  expect(touchingPlayer([enemy], player)).toBe(true);
  player.x--;
  expect(touchingPlayer([enemy], player)).toBe(false);
});
