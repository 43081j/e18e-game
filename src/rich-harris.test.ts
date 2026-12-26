import { expect, test } from 'vitest';
import { updateContributor } from './contributor.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { createRich } from './rich-harris.ts';
import { createWave } from './waves.ts';
import { createRoutes } from './walls.ts';

function flight() {
  const wave = createWave();
  const player = createPlayer();
  wave.routes = createRoutes([]);
  const logo = createRich({ x: 100, y: 100 }, []);
  wave.contributor = logo;
  const kills: Enemy[] = [];
  function tick(frames: number) {
    for (let i = 0; i < frames; i++)
      updateContributor(wave, player, 1 / 60, kills);
  }
  return { wave, logo, kills, tick };
}

test('the logo pierces enemies and can damage them again after bouncing', () => {
  const { wave, logo, tick, kills } = flight();
  const first = createEnemy(140, 100);
  const second = createEnemy(170, 100);
  wave.enemies.push(first, second);
  wave.routes = createRoutes([{ left: 240, right: 256, top: 80, bottom: 128 }]);
  tick(55);
  expect(logo.phase).toBe('flight');
  expect(first.health).toBe(1);
  expect(second.health).toBe(1);
  tick(20);
  expect(logo.dx).toBeLessThan(0);
  tick(30);
  expect(kills).toEqual([second, first]);
  tick(42);
  expect(logo.dx).toBeGreaterThan(0);
});

test('a quick rebound respects the cooldown and the logo expires after six seconds', () => {
  const { wave, logo, tick } = flight();
  const enemy = createEnemy(100, 52);
  wave.enemies.push(enemy);
  tick(52);
  expect(logo.dy).toBeGreaterThan(0);
  expect(enemy.health).toBe(1);
  tick(330);
  expect(wave.contributor).toBeDefined();
  tick(10);
  expect(wave.contributor).toBeUndefined();
});

test('clearing the wave cancels the throw without delaying rewards', () => {
  const { wave, tick } = flight();
  wave.pending = 0;
  tick(1);
  expect(wave.contributor).toBeUndefined();
});
