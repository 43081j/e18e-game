import { expect, test } from 'vitest';
import { createEnemy } from './enemy.ts';
import { rollPickup, updatePickup } from './pickup.ts';
import { createPlayer } from './player.ts';
import { createWave } from './waves.ts';

test('a room pickup waits for combat and applies its own effect once', () => {
  const wave = createWave();
  const player = createPlayer();
  player.health -= 2;
  const item = rollPickup(1, {
    firstWave: 1,
    chance: 1,
    lifetime: 5,
    sprite: ['h'],
    onCollect(_wave, _position, recipient) {
      recipient.health++;
    },
  })!;
  wave.pickup = item;
  updatePickup(wave, player, 3);
  expect(item.phase).toBe('waiting');
  wave.enemies.push(createEnemy());
  updatePickup(wave, player, 0);
  expect(item.phase).toBe('sparkle');
  player.x = item.x;
  player.y = item.y;
  const before = player.health;
  updatePickup(wave, player, 0.4);
  expect(player.health).toBe(before);
  updatePickup(wave, player, 0.1);
  updatePickup(wave, player, 0.1);
  expect(player.health).toBe(before + 1);
  expect(wave.pickup).toBeUndefined();
  expect(wave.contributor).toBeUndefined();
});
