import { expect, test, vi } from 'vitest';
import { rollContributorPickup, updateContributor } from './contributor.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { createRich } from './rich-harris.ts';
import { createWave } from './waves.ts';
import { createRoutes } from './walls.ts';

test('Rich and Zorro share one contributor chance', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.149);
  try {
    const wave = createWave();
    const player = createPlayer();
    expect(rollContributorPickup(2)).toBeUndefined();
    for (const [choice, name] of [
      [0.49, 'Zorro'],
      [0.5, 'Rich Harris'],
    ] as const) {
      random.mockReturnValueOnce(choice);
      const pickup = rollContributorPickup(3)!;
      pickup.definition.onCollect(wave, { x: 100, y: 100 }, player);
      expect(wave.contributor?.name).toBe(name);
      random.mockReturnValueOnce(choice).mockReturnValueOnce(0.15);
      expect(rollContributorPickup(3)).toBeUndefined();
    }
  } finally {
    random.mockRestore();
  }
});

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
