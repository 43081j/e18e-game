import { expect, test } from 'vitest';
import { updateContributor } from './contributor.ts';
import { createCooper } from './cooper.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { createRoutes } from './walls.ts';
import { createWave } from './waves.ts';

function encounter(...enemies: Enemy[]) {
  const wave = createWave();
  wave.routes = createRoutes([]);
  wave.pending = 0;
  wave.enemies = enemies;
  const player = createPlayer();
  const cooper = createCooper();
  wave.contributor = cooper;
  const kills: Enemy[] = [];
  function tick(frames: number) {
    for (let i = 0; i < frames; i++)
      updateContributor(wave, player, 1 / 60, kills);
  }
  return { wave, cooper, player, kills, tick };
}

test('Cooper targets a cluster and the bomb stays put after release', () => {
  const lone = createEnemy(35, 80);
  const escaping = createEnemy(192, 120);
  const nearby = createEnemy(215, 120);
  const { wave, cooper, player, kills, tick } = encounter(
    lone,
    escaping,
    nearby,
  );
  tick(60);
  expect(cooper).toMatchObject({ phase: 'fuse', x: 192, y: 120 });
  expect(kills).toHaveLength(0);
  escaping.x += 73;
  const health = player.health;
  tick(30);
  expect(cooper.phase).toBe('blast');
  expect(kills).toEqual([nearby]);
  expect(wave.enemies).toEqual([lone, escaping]);
  expect(player.health).toBe(health);
  tick(20);
  expect(wave.contributor).toBeUndefined();
});

test('the blast respects cover and damages each target once', () => {
  const boss = createEnemy(120, 100, 'node');
  const hidden = createEnemy(170, 100);
  const { wave, tick } = encounter(boss, hidden, createEnemy(90, 100));
  wave.routes = createRoutes([{ left: 140, right: 156, top: 80, bottom: 128 }]);
  const hp = boss.health;
  tick(120);
  expect(boss.health).toBe(hp - 6);
  expect(hidden.health).toBe(3);
});

test('the blast releases bundle drops once without hitting them', () => {
  const bundle = createEnemy(120, 100, 'bundle');
  bundle.health = 6;
  const { wave, kills, tick } = encounter(bundle);
  const prior = createEnemy(240, 100, 'bundle');
  prior.health = 0;
  kills.push(prior);
  tick(90);
  expect(kills).toEqual([prior, bundle]);
  expect(wave.enemies).toHaveLength(4);
  expect(wave.enemies.every((enemy) => enemy.health === 3)).toBe(true);
});

test('Cooper waits through a gap in spawns and leaves if the wave ends early', () => {
  const { wave, tick, cooper } = encounter();
  wave.pending = 1;
  tick(10);
  expect(cooper.time).toBe(0);
  wave.enemies.push(createEnemy());
  wave.pending = 0;
  tick(40);
  expect(cooper.phase).toBe('fuse');
  wave.enemies.length = 0;
  tick(1);
  expect(wave.contributor).toBeUndefined();
});
