import { expect, test } from 'vitest';
import { updateDirections } from './touch.ts';

test('the stick ignores small movements and stops when recentered', () => {
  const keys = new Set<string>();
  updateDirections(keys, 5, -5);
  expect(keys.size).toBe(0);
  updateDirections(keys, 20, -15);
  expect(keys).toEqual(new Set(['ArrowRight', 'ArrowUp']));
  updateDirections(keys, 2, 1);
  expect(keys.size).toBe(0);
});

test('turning across an axis replaces directions without requiring a release', () => {
  const keys = new Set<string>();
  updateDirections(keys, -30, 12);
  expect([...keys]).toEqual(['ArrowLeft']);
  updateDirections(keys, -30, 13);
  expect(keys).toEqual(new Set(['ArrowLeft', 'ArrowDown']));
  updateDirections(keys, 2, 30);
  expect([...keys]).toEqual(['ArrowDown']);
});
