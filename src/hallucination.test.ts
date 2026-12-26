import { expect, test, vi } from 'vitest';
import { damageBlast } from './blast.ts';
import { damageEnemy, type Enemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { createRoutes } from './walls.ts';
import { planWave } from './wave-plan.ts';
import { createWave, updateWave } from './waves.ts';

function encounter() {
  const wave = createWave(16);
  const player = createPlayer();
  updateWave(wave, player, 0);
  const [source] = wave.enemies;
  wave.routes = createRoutes([]);
  source.x = 96;
  source.y = 120;
  const kills: Enemy[] = [];
  return { wave, player, source, kills };
}

test('wave 16 demonstrates a one-hit copy before reinforcements', () => {
  const { wave, player, source, kills } = encounter();
  expect(wave.introduction).toBe('hallucination');
  updateWave(wave, player, 1);
  expect(wave.enemies).toHaveLength(1);
  updateWave(wave, player, 0.2);
  expect(wave.enemies[1]).toMatchObject({ kind: 'illusion', health: 1 });
  expect(wave.introduction).toBe('hallucination');
  damageEnemy(wave.enemies, 1, { damage: 1 }, kills);
  expect(kills).toHaveLength(0);
  expect(wave.enemies).toEqual([source]);
});

test('two live copies at most, both vanish immediately with the original', () => {
  const { wave, player, source, kills } = encounter();
  wave.pending = 0;
  for (let i = 0; i < 4; i++) updateWave(wave, player, 2);
  expect(wave.enemies).toHaveLength(3);
  damageEnemy(wave.enemies, 0, { damage: source.health }, kills);
  expect(kills).toEqual([source]);
  expect(wave.cleared).toBe(true);
});

test('a blast hitting the whole group only earns one kill', () => {
  const { wave, player, source, kills } = encounter();
  updateWave(wave, player, 1.2);
  damageBlast(source, 64, { damage: 10 }, wave.enemies, [], kills);
  expect(wave.enemies).toHaveLength(0);
  expect(kills).toEqual([source]);
});

test('copies leave room for the next chain', () => {
  const { wave, player } = encounter();
  wave.plan = ['chain'];
  wave.pending = 1;
  wave.spawnEnemy(50, 50, 'dependency');
  wave.spawnEnemy(70, 50, 'dependency');
  updateWave(wave, player, 2);
  expect(wave.enemies.filter((e) => e.kind === 'chain')).toHaveLength(5);
  expect(wave.enemies).toHaveLength(8);
});

test('copies avoid walls and contact with the player', () => {
  const { wave, player, source } = encounter();
  player.x = source.x + 10;
  player.y = source.y;
  wave.routes = createRoutes([{ left: 80, right: 115, top: 140, bottom: 162 }]);
  updateWave(wave, player, 1.2);
  const copy = wave.enemies[1];
  expect(copy.y).toBeLessThan(source.y);
  expect(
    Math.hypot(copy.x - player.x, copy.y - player.y),
  ).toBeGreaterThanOrEqual(36);
});

test('later waves can roll at most one Hallucination', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.3);
  try {
    expect(planWave(14)).not.toContain('hallucination');
    for (const number of [17, 21, 99])
      expect(
        planWave(number).filter((group) => group === 'hallucination'),
      ).toHaveLength(1);
  } finally {
    random.mockRestore();
  }
});
