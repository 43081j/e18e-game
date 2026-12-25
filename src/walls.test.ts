import { expect, test } from 'vitest';
import { createEnemy, moveEnemy, findContact } from './enemy.ts';
import { createPlayer, movePlayer } from './player.ts';
import { selectTarget } from './targeting.ts';
import { createRoutes, nextLayout, updateRoutes, wallHit } from './walls.ts';
import { createWeapon, updateWeapon } from './weapon.ts';

const walls = [{ left: 224, top: 104, right: 240, bottom: 136 }];

test('the player slides along cover without crossing it', () => {
  const player = createPlayer();
  movePlayer(player, new Set(['KeyD']), 1, walls);
  expect(player.x).toBe(216);
  movePlayer(player, new Set(['KeyD', 'KeyS']), 0.1, walls);
  expect(player.x).toBe(216);
  expect(player.y).toBeGreaterThan(120);
});

test('a dependency goes around cover and reaches the player', () => {
  const player = createPlayer();
  const enemy = createEnemy(272, 120);
  const routes = createRoutes(walls);
  updateRoutes(routes, player);
  for (let i = 0; i < 100; i++) {
    const before = { ...enemy };
    moveEnemy(enemy, player, 0.05, routes);
    expect(
      wallHit(walls, before, enemy.x - before.x, enemy.y - before.y, 8),
    ).toBe(Infinity);
  }
  expect(findContact([enemy], player)).toBe(enemy);
});

test('auto-aim skips a nearer enemy behind cover', () => {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const visible = createEnemy(268, 48);
  expect(selectTarget(player, [createEnemy(264, 120), visible], walls)).toBe(
    visible,
  );
});

test.each([192, 216])(
  'cover stops shots from x=%i including a muzzle inside the wall',
  (x) => {
    const player = createPlayer();
    player.x = x;
    player.facing = { x: 1, y: 0 };
    const enemy = createEnemy(260, 120);
    const weapon = createWeapon();
    updateWeapon(weapon, player, true, 0, undefined, [enemy], walls);
    updateWeapon(weapon, player, false, 0.5, undefined, [enemy], walls);
    expect(weapon.shots[0].active).toBe(false);
    expect(enemy.health).toBe(3);
  },
);

test('the layout changes without putting a wall on the player', () => {
  const initial = createRoutes().walls;
  const next = nextLayout(initial, createPlayer());
  const player = { x: next[0].left, y: next[0].top };
  const alternate = nextLayout(initial, player);
  expect(alternate).not.toBe(initial);
  expect(alternate).not.toBe(next);
  expect(wallHit(alternate, player, 0, 0, 8)).toBe(Infinity);
});
