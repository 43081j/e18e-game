import { expect, test } from 'vitest';
import { updateBoss } from './boss.ts';
import { warningDuration } from './cve.ts';
import { damageEnemy, moveEnemy } from '../enemy.ts';
import { createPlayer, startDash, updateHealth } from '../player.ts';
import { createWave, updateWave } from '../waves.ts';
import { createLoadout } from '../loadout.ts';
import { useE18e } from '../e18e.ts';

function encounter(number = 15) {
  const wave = createWave(number);
  const player = createPlayer();
  updateWave(wave, player, 0);
  const leader = wave.leader!;
  const boss = leader.boss;
  if (boss?.name !== 'CVE') throw new Error('Expected CVE');
  const tick = (seconds: number, cleaned = false) =>
    updateBoss(leader, boss, wave, player, seconds, cleaned);
  return { wave, player, leader, boss, tick };
}

test.each([15, 35])(
  'CVE on wave %i alternates reduced and full damage',
  (number) => {
    const { wave, leader, boss, tick } = encounter(number);
    expect(wave.routes.walls).toHaveLength(0);
    const shoot = () => damageEnemy(wave.enemies, 0, { damage: 1 }, []);
    shoot();
    expect(leader.health).toBe(boss.maxHealth - 0.25);
    tick(4);
    shoot();
    expect(leader.health).toBe(boss.maxHealth - 1.25);
    tick(3);
    expect(boss.shielded).toBe(true);
  },
);

test('summons are capped and infection only speeds up nearby packages', () => {
  const { wave, leader, player, tick } = encounter();
  tick(0.8);
  expect(wave.enemies).toHaveLength(3);
  for (const enemy of wave.enemies.slice(1)) {
    expect(enemy).toMatchObject({ kind: 'malicious', infected: true });
    expect(
      Math.hypot(enemy.x - player.x, enemy.y - player.y),
    ).toBeGreaterThanOrEqual(34);
  }
  const minion = wave.enemies[1];
  const distance = () => Math.hypot(minion.x - player.x, minion.y - player.y);
  const before = distance();
  moveEnemy(minion, player, 0.1);
  expect(before - distance()).toBeCloseTo(5.4);
  minion.x = (leader.x + player.x) / 2 + 30;
  tick(0);
  expect(minion.infected).toBe(false);
  const after = distance();
  moveEnemy(minion, player, 0.1);
  expect(after - distance()).toBeCloseTo(3.6);
  tick(3.5);
  tick(3.5);
  expect(wave.enemies).toHaveLength(5);
});

test('corruption warns, stays in place, respects dash and expires', () => {
  const { player, boss, tick } = encounter();
  expect(tick(1.6)).toBeUndefined();
  const patch = boss.patches[0];
  expect(patch.age).toBe(-warningDuration);
  expect(tick(warningDuration)).toBe(patch);
  const health = player.health;
  startDash(player, new Set());
  updateHealth(player, patch, 0);
  expect(player.health).toBe(health);
  player.x += 60;
  expect(tick(0)).toBeUndefined();
  tick(2);
  tick(1.3);
  expect(boss.patches).not.toContain(patch);
});

test('e18e bypasses the firewall and purges active corruption and summons', () => {
  const { player, wave, leader, boss, tick } = encounter();
  tick(1.6);
  expect(tick(1)).toBeDefined();
  const loadout = createLoadout();
  loadout.item = 'e18e';
  useE18e(loadout, wave.enemies, player);
  expect(tick(0, true)).toBeUndefined();
  expect(leader.health).toBe(boss.maxHealth * 0.6);
  expect(boss.patches).toHaveLength(0);
  expect(wave.enemies).toEqual([leader]);
});

test('defeating CVE immediately ends infection and floor damage', () => {
  const { wave, boss, tick } = encounter();
  tick(1.6);
  expect(tick(1)).toBeDefined();
  damageEnemy(wave.enemies, 0, { damage: boss.maxHealth * 4 }, []);
  expect(tick(0)).toBeUndefined();
  expect(wave.enemies).toHaveLength(2);
  for (const enemy of wave.enemies) expect(enemy.infected).toBe(false);
});
