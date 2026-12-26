import { expect, test } from 'vitest';
import { updateBoss } from './boss.ts';
import { coughTime, dustLifetime, nodeActions } from './node-js.ts';
import { damageEnemy, moveEnemy, type Enemy } from '../enemy.ts';
import {
  createPlayer,
  movePlayer,
  startDash,
  updateHealth,
} from '../player.ts';
import { createWave, nextWave, updateWave } from '../waves.ts';
import { useE18e } from '../e18e.ts';
import { createLoadout } from '../loadout.ts';

function encounter() {
  const player = createPlayer();
  const wave = createWave();
  wave.number = 9;
  wave.pending = 0;
  nextWave(wave, player);
  updateWave(wave, player, 0);
  const node = wave.leader!;
  const boss = node.boss;
  if (boss?.name !== 'Node.js 0.4') throw new Error('Expected Node.js 0.4');
  const tick = (seconds: number, cleaned = false) =>
    updateBoss(node, boss, wave, player, seconds, cleaned);
  const attack = (name: (typeof nodeActions)[number]) => {
    boss.attack = nodeActions.indexOf(name);
    boss.remaining = 0;
    tick(0);
  };
  return { wave, player, node, boss, tick, attack };
}

test('wave ten features a lone, shuffling Node.js 0.4 who stops before a slam', () => {
  const { wave, node, boss, player, tick } = encounter();
  expect(wave.enemies).toEqual([node]);
  expect(wave.routes.walls).toHaveLength(0);
  expect(boss.intro).toBeGreaterThan(0);
  const x = node.x;
  moveEnemy(node, player, 0.1);
  expect(node.x).toBeGreaterThan(x);
  const stopped = node.x;
  boss.remaining = 0.4;
  moveEnemy(node, player, 0.1);
  expect(node.x).toBe(stopped);
  tick(0.4);
  expect(wave.shots).toHaveLength(14);
  expect(wave.shots[0].dx).toBeCloseTo(-wave.shots[7].dx);
});

test('dust targets the old position, warns first, then lingers until expiry', () => {
  const { player, boss, tick, attack } = encounter();
  attack('cough');
  expect(tick(coughTime - 0.1)).toBeUndefined();
  const x = player.x;
  player.x += 50;
  expect(tick(0.2)).toBeUndefined();
  expect(boss.dust?.x).toBe(x);
  player.x = x;
  expect(tick(0.1)).toBe(boss.dust);
  const hp = player.health;
  startDash(player, new Set(['KeyD']));
  for (let i = 0; i < 12; i++) {
    movePlayer(player, new Set(), 1 / 60);
    updateHealth(player, tick(1 / 60), 1 / 60);
  }
  expect(player.health).toBe(hp);
  for (let i = 0; i < 4; i++) tick(dustLifetime / 4);
  expect(boss.dust).toBeUndefined();
});

test('only surviving polyfills heal the boss', () => {
  const { wave, node, tick, attack } = encounter();
  node.health = 50;
  attack('repair');
  expect(wave.enemies.slice(1).map((e) => e.kind)).toEqual([
    'polyfill',
    'polyfill',
  ]);
  const kills: Enemy[] = [];
  damageEnemy(wave.enemies, 1, { damage: 2 }, kills);
  expect(kills).toHaveLength(1);
  for (let i = 0; i < 360; i++) tick(1 / 60);
  expect(node.health).toBe(54);
  expect(wave.enemies).toEqual([node]);
});

test('losing his glasses speeds up attacks and adds shots', () => {
  const { wave, node, boss, tick, attack } = encounter();
  attack('slam');
  const normal = boss.remaining;
  wave.shots.length = 0;
  node.health = 25;
  tick(0.1);
  expect(boss.glassesTime).toBeGreaterThan(0);
  attack('slam');
  expect(boss.remaining).toBeLessThan(normal);
  expect(wave.shots).toHaveLength(18);
  node.health = 30;
  tick(0.7);
  expect(boss.angry).toBe(true);
  expect(boss.glassesTime).toBe(0);
});

test('cleanup dispels dust and patches, and the boss cannot be revived after death', () => {
  const { wave, node, boss, player, tick, attack } = encounter();
  attack('cough');
  attack('repair');
  const loadout = createLoadout();
  loadout.item = 'e18e';
  const effect = useE18e(loadout, wave.enemies, player);
  tick(0, true);
  expect(effect?.packages).toHaveLength(2);
  expect(boss.dust).toBeUndefined();
  expect(node.health).toBe(48);
  attack('repair');
  damageEnemy(wave.enemies, 0, { damage: 48 }, []);
  tick(0);
  expect(wave.cleared).toBe(true);
  nextWave(wave, player);
  expect(wave.number).toBe(11);
  expect(wave.routes.walls.length).toBeGreaterThan(0);
});
