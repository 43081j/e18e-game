import { expect, test } from 'vitest';
import { updateBomb } from './bomb.ts';
import type { Enemy } from './enemy.ts';
import { items, purchaseItem, useItem } from './items.ts';
import { createLoadout } from './loadout.ts';
import { createPlayer, updateHealth } from './player.ts';
import { createWave, nextWave } from './waves.ts';

function run() {
  const player = createPlayer();
  const loadout = createLoadout();
  const wave = createWave(5);
  const buy = (name: string, saved = 1000) =>
    purchaseItem(
      loadout,
      player,
      items.find((item) => item.name === name)!,
      saved,
    );
  const use = (health = 5) => useItem(loadout, wave, player, health);
  return { player, loadout, wave, buy, use };
}

test('shield absorbs two separate hits and refills only missing hearts', () => {
  const { player, loadout, buy } = run();
  expect(buy('Shield', 149)).toBe(false);
  expect(buy('Shield', 150)).toBe(true);
  expect(buy('Shield')).toBe(false);
  expect(player.shield).toBe(2);
  const hit = { x: 0, y: 0 };
  updateHealth(player, hit, 0);
  updateHealth(player, hit, 0);
  expect(player.shield).toBe(1);
  expect(buy('Shield', 225)).toBe(true);
  expect(loadout.spent).toBe(225);
  updateHealth(player, hit, 2);
  updateHealth(player, hit, 2);
  expect(player).toMatchObject({ shield: 0, health: 5 });
  updateHealth(player, hit, 2);
  expect(player.health).toBe(4);
});

test('only one active item fits, alongside a shield, across wave boundaries', () => {
  const { player, wave, loadout, buy } = run();
  expect(buy('Bomb')).toBe(true);
  expect(buy('e18e')).toBe(false);
  expect(buy('Revert')).toBe(false);
  expect(buy('Shield')).toBe(true);
  wave.pending = 0;
  nextWave(wave, player);
  expect(player.shield).toBe(2);
  expect(loadout.item).toBe('Bomb');
  expect(loadout.spent).toBe(250);
});

test('Revert restores only red hearts up to the wave starting health', () => {
  const { player, loadout, buy, use } = run();
  buy('Revert');
  expect(use(4)).toBeUndefined();
  player.health = 4;
  expect(use(4)).toBeUndefined();
  player.health = 1;
  expect(use(4)?.kind).toBe('Revert');
  expect(player).toMatchObject({ health: 4, shield: 0 });
  expect(loadout.item).toBeUndefined();
  expect(buy('e18e')).toBe(true);
});

test('Bomb stays at the drop site and hits only targets inside when the fuse ends', () => {
  const { player, wave, loadout, buy, use } = run();
  buy('Bomb');
  const { x, y } = player;
  const bomb = use();
  if (bomb?.kind !== 'Bomb') throw new Error('Expected a dropped bomb');
  expect(loadout.item).toBeUndefined();
  expect(use()).toBeUndefined();
  const kills: Enemy[] = [];
  const escaping = wave.spawnEnemy(x + 20, y, 'dependency');
  const arriving = wave.spawnEnemy(x + 90, y, 'dependency');
  const bundle = wave.spawnEnemy(x - 50, y, 'bundle');
  player.x += 100;
  updateBomb(bomb, wave, player, 0.94, kills);
  expect(bomb).toMatchObject({ phase: 'fuse', x, y });
  expect(kills).toHaveLength(0);
  expect(bundle.opened).toBe(false);
  escaping.x = player.x;
  arriving.x = x;
  updateBomb(bomb, wave, player, 0.01, kills);
  expect(bomb.phase).toBe('blast');
  expect(kills).toEqual([arriving]);
  expect(escaping.health).toBe(3);
  expect(bundle).toMatchObject({ health: 2, opened: true });
  expect(wave.enemies).toHaveLength(4);
  expect(player.health).toBe(5);
  expect(updateBomb(bomb, wave, player, 0.25, kills)).toBe(true);
  expect(kills).toEqual([arriving]);
});

test('a wave ending during the fuse retires the bomb', () => {
  const { player, wave, buy, use } = run();
  buy('Bomb');
  const bomb = use();
  if (bomb?.kind !== 'Bomb') throw new Error('Expected a dropped bomb');
  wave.pending = 0;
  expect(updateBomb(bomb, wave, player, 0.1, [])).toBe(true);
});

test('e18e also removes hostile projectiles', () => {
  const { wave, buy, use } = run();
  buy('e18e');
  wave.spawnEnemy(50, 50, 'dependency');
  wave.shots.push({ x: 50, y: 50, dx: 1, dy: 0, radius: 2 });
  expect(use()?.kind).toBe('e18e');
  expect(wave.shots).toHaveLength(0);
});
