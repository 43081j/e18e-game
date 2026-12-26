import { moveEnemy } from './enemy.ts';
import {
  activeLimit,
  isBoss,
  planWave,
  spawnInterval,
  threatCost,
} from './wave-plan.ts';
import { expect, test, vi } from 'vitest';
import { createPlayer } from './player.ts';
import { createWave, nextWave, updateWave } from './waves.ts';

test('clearing a wave gives a break and the next wave staggers its enemies', () => {
  const wave = createWave();
  const player = createPlayer();
  updateWave(wave, player, 0);
  expect(wave.enemies).toHaveLength(1);
  wave.enemies.pop();
  updateWave(wave, player, 0.8);
  expect(wave.enemies).toHaveLength(0);
  expect(wave.cleared).toBe(false);
  updateWave(wave, player, 0.8);
  updateWave(wave, player, 0.8);
  expect(wave.enemies).toHaveLength(2);
  expect(wave.pending).toBe(0);
  expect(wave.cleared).toBe(false);
  wave.enemies.length = 0;
  updateWave(wave, player, 0);
  expect(wave.cleared).toBe(true);
  updateWave(wave, player, 60);
  expect(wave.enemies).toHaveLength(0);
  nextWave(wave, player);
  updateWave(wave, player, 0);
  expect(wave.number).toBe(2);
  expect(wave.enemies).toHaveLength(1);
  expect(wave.pending).toBe(3);
  for (let i = 0; i < 3; i++) updateWave(wave, player, 0.8);
  expect(wave.enemies).toHaveLength(4);
  expect(wave.pending).toBe(0);
});

test('spawns skip entrances near the player', () => {
  const player = createPlayer();
  const wave = createWave();
  updateWave(wave, player, 0);
  const first = wave.enemies[0];
  player.x = first.x;
  player.y = first.y;
  const restart = createWave();
  updateWave(restart, player, 0);
  const enemy = restart.enemies[0];
  expect(
    Math.hypot(enemy.x - player.x, enemy.y - player.y),
  ).toBeGreaterThanOrEqual(80);
});

test('wave three opens with a swarm and counts it as one spawn group', () => {
  const player = createPlayer();
  const wave = createWave();
  for (let n = 1; n <= 2; n++) {
    while (wave.pending) updateWave(wave, player, 0.8);
    expect(wave.enemies.every((enemy) => enemy.kind === 'dependency')).toBe(
      true,
    );
    wave.enemies.length = 0;
    nextWave(wave, player);
  }
  updateWave(wave, player, 0);
  expect(wave.enemies).toHaveLength(3);
  expect(wave.pending).toBe(2);
  for (const enemy of wave.enemies) {
    expect(enemy).toMatchObject({ kind: 'microdependency', health: 1 });
    expect(
      Math.hypot(enemy.x - player.x, enemy.y - player.y),
    ).toBeGreaterThanOrEqual(80);
    for (const other of wave.enemies) {
      if (enemy === other) continue;
      expect(Math.hypot(enemy.x - other.x, enemy.y - other.y)).toBeGreaterThan(
        enemy.radius + other.radius,
      );
    }
  }
  updateWave(wave, player, 0.8);
  expect(wave.enemies).toHaveLength(3);
  updateWave(wave, player, 0.8);
  updateWave(wave, player, 0.8);
  expect(wave.enemies).toHaveLength(5);
  expect(wave.pending).toBe(0);
  wave.enemies.splice(3);
  expect(wave.cleared).toBe(false);
  wave.enemies.length = 0;
  expect(wave.cleared).toBe(true);
});

test('a chain waits for five available places and the next spawn stays staggered', () => {
  const player = createPlayer();
  const wave = createWave();
  wave.plan = ['dependency', 'chain', 'dependency'];
  updateWave(wave, player, 0);
  updateWave(wave, player, 5);
  expect(wave.pending).toBe(2);
  wave.enemies.pop();
  expect(wave.cleared).toBe(false);
  updateWave(wave, player, 0);
  expect(wave.enemies).toHaveLength(5);
  wave.enemies.pop();
  updateWave(wave, player, 0.4);
  expect(wave.pending).toBe(1);
  updateWave(wave, player, 0.4);
  expect(wave.pending).toBe(0);
});

test.each([
  [1, 0.8],
  [6, 0.7],
  [11, 0.6],
  [16, 0.5],
  [21, 0.5],
])(
  'wave %i keeps the introduction pause then staggers groups by %ss',
  (number, interval) => {
    const player = createPlayer();
    const wave = createWave(number);
    wave.plan = ['dependency', 'dependency', 'dependency'];
    wave.pending = wave.plan.length;
    updateWave(wave, player, 0);
    expect(wave.delay).toBe(1.6);
    updateWave(wave, player, 1.6);
    expect(wave.delay).toBe(interval);
    updateWave(wave, player, interval - 0.01);
    expect(wave.pending).toBe(1);
    updateWave(wave, player, 0.01);
    expect(wave.pending).toBe(0);
  },
);

test('the active cap rises gradually and stays bounded', () => {
  expect([1, 6, 9, 12, 100].map(activeLimit)).toEqual([5, 5, 6, 7, 14]);
});

test.each([0, 0.35, 0.65, 0.99])(
  'wave costs climb only on regular waves (roll %s)',
  (roll) => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(roll);
    try {
      let budget = 11;
      for (let number = 7; number <= 41; number++) {
        const plan = planWave(number);
        if (number % 5 === 0) {
          expect(plan).toHaveLength(1);
          expect(isBoss(plan[0])).toBe(true);
          continue;
        }
        let spent = 0;
        for (const kind of plan) {
          if (isBoss(kind)) throw new Error('Unexpected boss');
          spent += threatCost[kind];
        }
        expect(spent).toBe(budget++);
        expect(new Set(plan).size).toBeGreaterThan(1);
      }
    } finally {
      random.mockRestore();
    }
  },
);

test('grown Slop costs extra and cannot appear before wave nine or exceed the budget', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
  try {
    expect(planWave(8)).not.toContain('grown-slop');
    random
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.7)
      .mockReturnValueOnce(0.99)
      .mockReturnValue(0);
    expect(planWave(9)).toEqual([
      'grown-slop',
      'bundle',
      'ai-slop',
      'dependency',
    ]);
  } finally {
    random.mockRestore();
  }
});

test('a later Slop can start at stage two and keeps its full growth interval', () => {
  const random = vi
    .spyOn(Math, 'random')
    .mockReturnValueOnce(0.99)
    .mockReturnValue(0);
  try {
    const wave = createWave();
    const player = createPlayer();
    wave.number = 8;
    wave.pending = 0;
    nextWave(wave, player);
    updateWave(wave, player, 0);
    const slop = wave.enemies[0];
    expect(slop).toMatchObject({ kind: 'ai-slop', health: 4, radius: 9 });
    moveEnemy(slop, player, 4.99);
    expect(slop.health).toBe(4);
    moveEnemy(slop, player, 0.01);
    expect(slop.health).toBe(6);
  } finally {
    random.mockRestore();
  }
});

test('first encounters introduce a group once per run and delay only its reinforcements', () => {
  const player = createPlayer();
  const wave = createWave();
  for (const expected of [
    'dependency',
    undefined,
    'microdependency',
    'bundle',
    undefined,
    'chain',
    'ai-slop',
  ]) {
    updateWave(wave, player, 0);
    expect(wave.introduction).toBe(expected);
    const interval = wave.number <= 5 ? 0.8 : 0.7;
    expect(wave.delay).toBe(expected ? 1.6 : interval);
    wave.introduction = undefined;
    while (wave.pending) {
      wave.enemies.length = 0;
      updateWave(wave, player, wave.delay);
      expect(wave.introduction).toBeUndefined();
      expect(wave.delay).toBe(interval);
    }
    wave.enemies.length = 0;
    nextWave(wave, player);
  }
  const restart = createWave();
  updateWave(restart, player, 0);
  expect(restart.introduction).toBe('dependency');
});

test.each(['polyfill', 'malicious'] as const)(
  'introduces %s when summoned, without changing boss timing',
  (kind) => {
    const wave = createWave(kind === 'polyfill' ? 10 : 15);
    updateWave(wave, createPlayer(), 0);
    expect(wave.introduction).toBeUndefined();
    const delay = wave.delay;
    wave.spawnEnemy(60, 60, kind);
    expect(wave.introduction).toBe(kind);
    wave.introduction = undefined;
    wave.spawnEnemy(100, 60, kind);
    expect(wave.introduction).toBeUndefined();
    expect(wave.delay).toBe(delay);
  },
);

test.each([
  [20, 1, 9, 0.5],
  [21, 1.05, 10, 0.5],
  [25, 1.05, 10, 0.5],
  [26, 1.1, 11, 0.47],
  [41, 1.25, 14, 0.38],
  [46, 1.3, 14, 0.35],
  [56, 1.4, 14, 0.35],
  [100, 1.4, 14, 0.35],
])(
  'wave %i scales pursuit and reinforcement pressure within the caps',
  (number, speed, limit, delay) => {
    const wave = createWave(number);
    expect(wave.enemySpeed).toBe(speed);
    expect(activeLimit(number)).toBe(limit);
    expect(spawnInterval(number)).toBe(delay);
  },
);

test('endless movement speeds up without speeding up Slop growth or increasing regular HP', () => {
  const player = createPlayer();
  const wave = createWave(55);
  wave.pending = 0;
  nextWave(wave, player);
  const slop = wave.spawnEnemy(40, player.y, 'ai-slop');
  moveEnemy(slop, player, 1, undefined, wave.enemySpeed);
  expect(slop.x).toBeCloseTo(40 + 32 * 1.4);
  expect(slop.slop?.age).toBe(1);
  expect(slop.health).toBe(2);
});

test.each([
  [25, 63],
  [30, 120],
  [35, 175],
  [45, 113],
  [65, 163],
])('wave %i scales boss health and the HUD together', (number, hp) => {
  const wave = createWave(number);
  updateWave(wave, createPlayer(), 0);
  expect(wave.leader?.health).toBe(hp);
  expect(wave.leader?.maxHealth).toBe(hp);
  expect(wave.leader?.boss?.maxHealth).toBe(hp);
});
