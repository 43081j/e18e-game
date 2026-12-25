import { expect, test } from 'vitest';
import { createPlayer } from './player.ts';
import { createWave, nextWave, updateWave } from './waves.ts';

test('clearing a wave gives a break and the next wave staggers its enemies', () => {
  const wave = createWave();
  const player = createPlayer();
  updateWave(wave, player, 0);
  expect(wave.enemies).toHaveLength(1);
  wave.enemies.pop();
  updateWave(wave, player, 0.4);
  expect(wave.enemies).toHaveLength(0);
  expect(wave.cleared).toBe(false);
  updateWave(wave, player, 0.4);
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
  expect(wave.pending).toBe(4);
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
  for (let i = 0; i < 4; i++) updateWave(wave, player, 0.8);
  expect(wave.enemies).toHaveLength(7);
  expect(wave.pending).toBe(0);
  wave.enemies.splice(3);
  expect(wave.cleared).toBe(false);
  wave.enemies.length = 0;
  expect(wave.cleared).toBe(true);
});
