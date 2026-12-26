import { expect, test } from 'vitest';
import { updateBoss } from './boss.ts';
import { useE18e } from '../e18e.ts';
import { damageEnemy, moveEnemy, type Enemy } from '../enemy.ts';
import { createLoadout } from '../loadout.ts';
import {
  createPlayer,
  movePlayer,
  startDash,
  updateHealth,
} from '../player.ts';
import { createWave, nextWave, updateWave } from '../waves.ts';

function encounter() {
  const player = createPlayer();
  const wave = createWave();
  wave.number = 4;
  wave.pending = 0;
  nextWave(wave, player);
  updateWave(wave, player, 0);
  const folder = wave.leader!;
  const boss = folder.boss;
  if (boss?.name !== 'node_modules') throw new Error('Expected node_modules');
  const tick = (seconds: number, cleaned = false) => {
    return updateBoss(folder, boss, wave, player, seconds, cleaned);
  };
  return { player, wave, folder, boss, tick };
}

test('wave five is an open boss arena and regular waves resume after the last kill', () => {
  const { player, wave, folder, boss } = encounter();
  expect(wave.routes.walls).toHaveLength(0);
  expect(wave.enemies).toEqual([folder]);
  expect(folder.kind).toBe('node_modules');
  expect(boss.intro).toBeGreaterThan(0);
  expect(wave.pending).toBe(0);
  const kills: Enemy[] = [];
  damageEnemy(wave.enemies, 0, { damage: folder.health }, kills);
  expect(kills).toEqual([folder]);
  expect(wave.cleared).toBe(true);
  nextWave(wave, player);
  expect(wave.leader).toBeUndefined();
  expect(wave.routes.walls.length).toBeGreaterThan(0);
  expect(wave.plan[0]).toBe('chain');
});

test('damage sheds each layer once and installs heal without regrowing layers', () => {
  const { wave, boss, folder, tick } = encounter();
  const radius = folder.radius;
  damageEnemy(wave.enemies, 0, { damage: boss.maxHealth / 2 }, []);
  tick(0);
  expect(folder.radius).toBeLessThan(radius);
  expect(boss.stage).toBe(2);
  expect(wave.enemies.slice(1).map((e) => e.kind)).toEqual([
    'microdependency',
    'microdependency',
  ]);
  for (let i = 0; i < 2; i++) {
    boss.install = 0;
    tick(0);
  }
  expect(folder.health).toBeGreaterThan(boss.maxHealth / 2);
  expect(wave.enemies).toHaveLength(5);
  boss.install = 0;
  tick(0);
  expect(wave.enemies).toHaveLength(5);
  expect(boss.stage).toBe(2);
});

test.each([false, true])(
  'a warned slam hits only once and can be dodged (dash %s)',
  (dash) => {
    const { folder, boss, tick, player } = encounter();
    const health = player.health;
    boss.slam = 0.5;
    expect(boss.windingUp).toBe(true);
    const x = folder.x;
    moveEnemy(folder, player, 0.1);
    expect(folder.x).toBe(x);
    player.x = x + 85;
    tick(0.5);
    if (dash) startDash(player, new Set(['KeyA']));
    for (let i = 0; i < 90; i++) {
      movePlayer(player, new Set(), 1 / 60);
      updateHealth(player, tick(1 / 60), 1 / 60);
    }
    expect(player.health).toBe(health - (dash ? 0 : 1));
  },
);

test('e18e clears summons and the shockwave without removing a healthy boss', () => {
  const { folder, boss, tick, wave, player } = encounter();
  boss.install = 0;
  tick(0);
  boss.slam = 0;
  tick(0);
  expect(boss.ring).toBeDefined();
  const loadout = createLoadout();
  loadout.item = 'e18e';
  const effect = useE18e(loadout, wave.enemies, player);
  tick(0, true);
  expect(effect?.packages).toHaveLength(1);
  expect(wave.enemies).toEqual([folder]);
  expect(folder.health).toBe(boss.maxHealth - Math.ceil(boss.maxHealth * 0.4));
  expect(boss.ring).toBeUndefined();
  expect(wave.cleared).toBe(false);
});
