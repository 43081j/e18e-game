import { expect, test } from 'vitest';
import { createPlayer } from './player.ts';
import { createWave, nextWave, updateWave } from './waves.ts';
import { findContact, moveEnemy } from './enemy.ts';
import { createRoutes, updateRoutes, wallHit } from './walls.ts';
import { createWeapon, updateWeapon } from './weapon.ts';
import { catalogue } from './loadout.ts';

function spawn() {
  const wave = createWave();
  const player = createPlayer();
  for (let n = 1; n < 5; n++) {
    while (wave.pending) updateWave(wave, player, 1);
    expect(wave.enemies.some((enemy) => enemy.kind === 'chain')).toBe(false);
    wave.enemies.length = 0;
    nextWave(wave, player);
  }
  wave.entrance = 0;
  updateWave(wave, player, 0);
  return { wave, player, enemies: wave.enemies };
}

test('wave five opens with five linked packages at a safe distance', () => {
  const { wave, player, enemies } = spawn();
  expect(enemies).toHaveLength(5);
  expect(wave.pending).toBe(6);
  for (const [i, enemy] of enemies.entries()) {
    expect(enemy).toMatchObject({ kind: 'chain', health: 1 });
    expect(enemy.link?.ahead).toBe(enemies[i - 1]);
    expect(
      Math.hypot(enemy.x - player.x, enemy.y - player.y),
    ).toBeGreaterThanOrEqual(80);
  }
});

test.each([0, 2, 4])(
  'breaking segment %i leaves only the surviving links intact',
  (index) => {
    const { player, enemies } = spawn();
    const original = [...enemies];
    const target = enemies[index];
    player.x = target.x - 6;
    player.y = target.y + 16;
    player.facing = { x: 0, y: -1 };
    const weapon = createWeapon();
    updateWeapon(weapon, player, true, 0, target, enemies);
    expect(weapon.kills).toEqual([target]);
    expect(enemies).toHaveLength(4);
    player.y += 60;
    for (const enemy of enemies) {
      const i = original.indexOf(enemy);
      const leader = i === 0 || i === index + 1;
      expect(enemy.link?.ahead).toBe(leader ? undefined : original[i - 1]);
      const y = enemy.y;
      moveEnemy(enemy, player, 0.05);
      if (leader) expect(enemy.y).toBeGreaterThan(y);
      else expect(enemy.y).toBeCloseTo(y);
    }
  },
);

test('esbuild pierces a full chain and records every kill', () => {
  const { enemies, player } = spawn();
  player.y = enemies[0].y - 2;
  player.facing = { x: 1, y: 0 };
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'esbuild')!;
  updateWeapon(weapon, player, true, 0, undefined, enemies);
  expect(enemies).toHaveLength(0);
  expect(weapon.kills).toHaveLength(5);
});

test.each([30, 60, 144])(
  'the tail rounds a partition and holds its spacing at %i fps',
  (fps) => {
    const { enemies, player } = spawn();
    player.x = 75;
    player.y = 56;
    const walls = [{ left: 180, top: 44, right: 196, bottom: 94 }];
    const routes = createRoutes(walls);
    updateRoutes(routes, player);
    for (let frame = 0; frame < fps * 6; frame++) {
      for (const enemy of enemies) {
        const before = { x: enemy.x, y: enemy.y };
        moveEnemy(enemy, player, 1 / fps, routes);
        if (
          wallHit(
            walls,
            before,
            enemy.x - before.x,
            enemy.y - before.y,
            enemy.radius,
          ) !== Infinity
        )
          throw Error('segment crossed cover');
      }
    }
    expect(findContact(enemies, player)).toBe(enemies[0]);
    for (const segment of enemies.slice(1)) {
      const { ahead } = segment.link!;
      expect(Math.hypot(segment.x - ahead.x, segment.y - ahead.y)).toBeCloseTo(
        18,
        1,
      );
    }
  },
);
