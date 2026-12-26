import { expect, test, vi } from 'vitest';
import { damageBlast } from './blast.ts';
import { revivalTime } from './dual-package.ts';
import { useE18e } from './e18e.ts';
import { damageEnemy, moveEnemy, type Enemy } from './enemy.ts';
import { createLoadout } from './loadout.ts';
import { createPlayer } from './player.ts';
import { planWave } from './wave-plan.ts';
import { createWave, updateWave } from './waves.ts';

function encounter() {
  const wave = createWave(11);
  const player = createPlayer();
  updateWave(wave, player, 0);
  const [esm, common] = wave.enemies;
  const kills: Enemy[] = [];
  const destroy = (enemy: Enemy) =>
    damageEnemy(
      wave.enemies,
      wave.enemies.indexOf(enemy),
      { damage: enemy.health },
      kills,
    );
  return { wave, player, esm, common, kills, destroy };
}

test('wave 11 introduces two linked packages moving independently', () => {
  const { wave, player, esm, common } = encounter();
  expect(wave.introduction).toBe('esm');
  expect(wave.delay).toBe(1.6);
  expect(esm.kind).toBe('esm');
  expect(common.kind).toBe('commonjs');
  expect(esm.dual?.other).toBe(common);
  expect(common.dual?.other).toBe(esm);
  const x = common.x;
  moveEnemy(esm, player, 0.1);
  expect(common.x).toBe(x);
  moveEnemy(common, player, 0.1);
  expect(common.x).toBeLessThan(x);
});

test.each([0, 1])(
  'only the completed pair awards both kills, starting with instance %i',
  (i) => {
    const { wave, player, kills, destroy } = encounter();
    wave.pending = 0;
    const first = wave.enemies[i];
    const second = wave.enemies[1 - i];
    destroy(first);
    expect(kills).toHaveLength(0);
    expect(wave.cleared).toBe(false);
    updateWave(wave, player, revivalTime - 0.01);
    expect(wave.enemies).toHaveLength(1);
    destroy(second);
    expect(kills).toEqual([first, second]);
    updateWave(wave, player, 10);
    expect(wave.cleared).toBe(true);
  },
);

test.each([30, 60, 144])(
  'the missing instance revives once after three seconds at %i fps',
  (fps) => {
    const { esm, common, player, wave, kills, destroy } = encounter();
    wave.pending = 0;
    wave.introduction = undefined;
    common.health = 1;
    destroy(esm);
    for (let frame = 1; frame < fps * revivalTime; frame++)
      updateWave(wave, player, 1 / fps);
    expect(wave.enemies).toHaveLength(1);
    updateWave(wave, player, 1 / fps);
    const revived = wave.enemies[1];
    expect(revived.kind).toBe('esm');
    expect(revived.health).toBe(esm.maxHealth);
    expect(revived.dual?.other).toBe(common);
    expect(common.health).toBe(1);
    expect(wave.introduction).toBeUndefined();
    expect(
      Math.hypot(revived.x - player.x, revived.y - player.y),
    ).toBeGreaterThanOrEqual(80);
    destroy(common);
    destroy(revived);
    expect(kills).toEqual([common, revived]);
    expect(wave.cleared).toBe(true);
  },
);

test('a pending revival reserves space under the active cap', () => {
  const { wave, player, common, destroy } = encounter();
  destroy(common);
  wave.spawnEnemy(100, 100, 'dependency');
  wave.spawnEnemy(100, 120, 'dependency');
  updateWave(wave, player, 2);
  expect(wave.enemies).toHaveLength(3);
  updateWave(wave, player, 1);
  expect(wave.enemies).toHaveLength(4);
  expect(wave.enemies.some((enemy) => enemy.kind === 'commonjs')).toBe(true);
});

test('a single blast can finish both instances', () => {
  const { wave, kills, esm, common } = encounter();
  common.x = esm.x + 10;
  common.y = esm.y;
  damageBlast(esm, 72, { damage: 6 }, wave.enemies, [], kills);
  expect(kills).toHaveLength(2);
  expect(wave.enemies).toHaveLength(0);
});

test('e18e completes a pair during the countdown', () => {
  const { wave, player, esm, destroy } = encounter();
  destroy(esm);
  const loadout = createLoadout();
  loadout.item = 'e18e';
  expect(useE18e(loadout, wave.enemies, player)?.packages).toHaveLength(2);
  expect(wave.enemies).toHaveLength(0);
});

test('random waves can include one pair only after its introduction', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.2);
  try {
    expect(planWave(9)).not.toContain('dual');
    for (const number of [12, 19, 21, 99])
      expect(planWave(number).filter((group) => group === 'dual')).toHaveLength(
        1,
      );
  } finally {
    random.mockRestore();
  }
});
