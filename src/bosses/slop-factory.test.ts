import { expect, test } from 'vitest';
import { updateBoss } from './boss.ts';
import { coreHealth, generatorHealth } from './slop-factory.ts';
import { createPlayer } from '../player.ts';
import { createWave, updateWave } from '../waves.ts';
import { damageEnemy, type Enemy } from '../enemy.ts';
import { selectTarget } from '../targeting.ts';
import { createLoadout } from '../loadout.ts';
import { useE18e } from '../e18e.ts';

function encounter(number = 20) {
  const wave = createWave(number);
  const player = createPlayer();
  updateWave(wave, player, 0);
  const core = wave.leader!;
  const boss = core.boss;
  if (boss?.name !== 'The Slop Factory')
    throw new Error('Expected the factory');
  function hit(enemy: Enemy, damage = enemy.health) {
    damageEnemy(wave.enemies, wave.enemies.indexOf(enemy), { damage }, []);
  }
  const tick = (seconds: number) =>
    updateBoss(core, boss, wave, player, seconds);
  return { wave, player, core, boss, tick, hit };
}

test.each([
  [20, 1],
  [40, 2],
  [60, 3],
])(
  'wave %i lets the player choose either generator before the core',
  (number, factor) => {
    const { wave, player, core, boss, hit } = encounter(number);
    expect(wave.enemies).toEqual([core, boss.left, boss.right]);
    expect(boss.maxHealth).toBe((coreHealth + 2 * generatorHealth) * factor);
    for (const part of [boss.right, boss.left]) {
      expect(part.health).toBe(generatorHealth * factor);
      player.x = part.x;
      expect(selectTarget(player, wave.enemies)).toBe(part);
      hit(core);
      expect(core.health).toBe(coreHealth * factor);
      hit(part);
    }
    expect(wave.cleared).toBe(false);
    expect(selectTarget(player, wave.enemies)).toBe(core);
    hit(core);
    expect(wave.cleared).toBe(true);
  },
);

test('the left belt produces dependencies, bundles and linked chains after the right is destroyed', () => {
  const { wave, boss, tick, hit } = encounter();
  hit(boss.right);
  tick(boss.packageTimer);
  expect(wave.enemies[2].kind).toBe('dependency');
  tick(boss.packageTimer);
  expect(wave.enemies[3].kind).toBe('bundle');
  tick(boss.packageTimer);
  const chain = wave.enemies.slice(4);
  expect(chain).toHaveLength(5);
  for (const [index, part] of chain.entries()) {
    expect(part.kind).toBe('chain');
    expect(part.link?.ahead).toBe(chain[index - 1]);
  }
  tick(boss.packageTimer);
  expect(wave.enemies).toHaveLength(9);
});

test('slop production escalates, caps and separates stationary enemies', () => {
  const { wave, boss, tick, hit } = encounter();
  hit(boss.left);
  for (const stage of [0, 1, 2]) {
    tick(boss.slopTimer);
    const product = wave.enemies[2];
    expect(product.slop?.stage).toBe(stage);
    hit(product);
  }
  for (let i = 0; i < 3; i++) tick(boss.slopTimer);
  expect(wave.enemies).toHaveLength(4);
  const [a, b] = wave.enemies.slice(2);
  expect(a.slop?.stage).toBe(3);
  expect(b.slop?.stage).toBe(3);
  expect(Math.abs(a.x - b.x)).toBeGreaterThan(a.radius + b.radius);
});

test('the belts wait for a clear exit before spawning', () => {
  const { boss, player, tick } = encounter();
  player.x = boss.left.x;
  player.y = boss.left.y + 36;
  tick(boss.packageTimer);
  expect(boss.packages).toBe(0);
  player.x = boss.right.x;
  tick(boss.slopTimer);
  expect(boss.packages).toBe(1);
  expect(boss.slops).toBe(0);
});

test('the exposed core alternates rings and aimed volleys, speeding up at low health', () => {
  const { wave, core, boss, tick, hit } = encounter();
  hit(boss.left);
  hit(boss.right);
  tick(boss.volleyTimer - 0.2);
  expect(boss.windingUp).toBe(true);
  expect(wave.shots).toHaveLength(0);
  tick(boss.volleyTimer);
  const firstInterval = boss.volleyTimer;
  const firstRing = wave.shots.length;
  expect(firstRing).toBeGreaterThan(5);
  wave.shots.length = 0;
  hit(core, core.health - 1);
  tick(firstInterval);
  expect(wave.shots).toHaveLength(5);
  expect(wave.shots[2].dy).toBeCloseTo(1);
  expect(boss.volleyTimer).toBeLessThan(firstInterval);
  wave.shots.length = 0;
  tick(boss.volleyTimer);
  expect(wave.shots.length).toBeGreaterThan(firstRing);
  expect(wave.enemies).toEqual([core]);
});

test.each([
  [0, 0],
  [28, 0],
  [0, 30],
  [30, 30],
])(
  'e18e deals 40%% across all surviving parts after %i and %i damage',
  (left, right) => {
    const { wave, boss, player, core, hit } = encounter();
    if (left) hit(boss.left, left);
    if (right) hit(boss.right, right);
    const loadout = createLoadout();
    loadout.item = 'e18e';
    useE18e(loadout, wave.enemies, player);
    expect(core.health + boss.left.health + boss.right.health).toBe(
      0.6 * boss.maxHealth - left - right,
    );
    if (boss.locked) expect(core.health).toBe(coreHealth);
  },
);
