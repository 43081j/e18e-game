import { afterEach, expect, test, vi } from 'vitest';
import {
  rollContributorPickup,
  zorroPaw,
  updateContributor,
} from './contributor.ts';
import { rollPickup, updatePickup } from './pickup.ts';
import { createEnemy, type Enemy } from './enemy.ts';
import { createPlayer } from './player.ts';
import { createWave } from './waves.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

test('the first chance of a visit is wave three', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.149);
  expect(rollPickup(2, zorroPaw)).toBeUndefined();
  expect(rollPickup(3, zorroPaw)).toBeDefined();
  random.mockReturnValue(0.15);
  expect(rollPickup(3, zorroPaw)).toBeUndefined();
});

test('all three contributors share a single 15% chance', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.149);
  const wave = createWave();
  const player = createPlayer();
  expect(rollContributorPickup(2)).toBeUndefined();
  for (const [choice, name] of [
    [0.32, 'Zorro'],
    [0.5, 'Rich Harris'],
    [0.67, 'Cooper'],
  ] as const) {
    random.mockReturnValueOnce(choice);
    const pickup = rollContributorPickup(3)!;
    pickup.definition.onCollect(wave, { x: 100, y: 100 }, player);
    expect(wave.contributor?.name).toBe(name);
    random.mockReturnValueOnce(choice).mockReturnValueOnce(0.15);
    expect(rollContributorPickup(3)).toBeUndefined();
  }
});

function encounter(...enemies: Enemy[]) {
  const wave = createWave();
  const player = createPlayer();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const item = rollPickup(3, zorroPaw)!;
  wave.pickup = item;
  wave.pending = 0;
  wave.enemies.push(...enemies);
  const kills: Enemy[] = [];
  function tick(frames: number) {
    for (let i = 0; i < frames; i++) {
      updateContributor(wave, player, 1 / 60, kills);
      updatePickup(wave, player, 1 / 60);
    }
  }
  tick(60);
  expect(item.phase).toBe('pickup');
  expect(
    Math.hypot(item.x - player.x, item.y - player.y),
  ).toBeGreaterThanOrEqual(65);
  function collect() {
    player.x = item.x;
    player.y = item.y;
    tick(1);
    expect(wave.pickup).toBeUndefined();
    expect(wave.contributor?.phase).toBe('enter');
  }
  return { wave, kills, tick, collect };
}

test('a missed paw expires and clearing a room never collects it', () => {
  const missed = encounter(createEnemy());
  missed.tick(600);
  expect(missed.wave.pickup).toBeUndefined();
  expect(missed.wave.contributor).toBeUndefined();
  expect(missed.kills).toHaveLength(0);
  const cleared = encounter(createEnemy());
  cleared.wave.enemies.length = 0;
  cleared.tick(1);
  expect(cleared.wave.pickup).toBeUndefined();
  expect(cleared.wave.contributor).toBeUndefined();
});

test('Zorro hits five distinct targets and leaves', () => {
  const bundle = createEnemy(80, 56, 'bundle');
  const { wave, collect, tick, kills } = encounter(
    bundle,
    ...Array.from({ length: 5 }, (_, i) => createEnemy(120 + i * 32, 56)),
  );
  collect();
  tick(300);
  expect(bundle.health).toBe(5);
  expect(kills).toHaveLength(4);
  expect(wave.enemies).toHaveLength(2);
  expect(wave.contributor).toBeUndefined();
});

test('if the player kills a target mid-leap Zorro moves on without crediting it twice', () => {
  const remaining = createEnemy(220, 56);
  const { wave, collect, tick, kills } = encounter(
    createEnemy(100, 56),
    remaining,
  );
  collect();
  tick(34);
  expect(wave.contributor?.phase).toBe('dash');
  wave.enemies.shift();
  tick(180);
  expect(kills).toEqual([remaining]);
  expect(wave.contributor).toBeUndefined();
});

test('slashes open damaged bundles and can hit the released dependencies', () => {
  const bundle = createEnemy(100, 56, 'bundle');
  bundle.health = 6;
  const { collect, tick, kills } = encounter(bundle);
  collect();
  tick(240);
  expect(bundle.opened).toBe(true);
  expect(bundle.health).toBe(3);
  expect(kills).toHaveLength(2);
});
