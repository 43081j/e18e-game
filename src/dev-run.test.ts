import { expect, test } from 'vitest';
import { maxTestWave, readSetup } from './dev-run.ts';
import { catalogue } from './loadout.ts';
import { createPlayer, maxHealth } from './player.ts';
import { createWave, nextWave, updateWave } from './waves.ts';

test.each(['W3C Arc', 'Web Standards'])(
  'wave links accept %s and a starting health',
  (weapon) => {
    const setup = readSetup(
      new URLSearchParams({ wave: '6', weapon, health: '3' }),
    );
    expect(setup).toMatchObject({
      wave: 6,
      gun: { name: 'W3C Arc' },
      health: 3,
    });
  },
);

test('malformed or excessive wave numbers never reach the planner', () => {
  for (const value of [
    '',
    '0',
    '-1',
    '2.5',
    'Infinity',
    'abc',
    String(maxTestWave + 1),
  ]) {
    expect(readSetup(new URLSearchParams({ wave: value }))).toBeUndefined();
  }
  expect(
    readSetup(new URLSearchParams('wave=3&weapon=unknown&health=0')),
  ).toEqual({ wave: 3, gun: catalogue[0], health: maxHealth });
});

test.each([5, 10])(
  'starting directly at wave %i uses the boss arena and resumes regular progression',
  (number) => {
    const wave = createWave(number);
    const player = createPlayer();
    expect(wave.routes.walls).toHaveLength(0);
    updateWave(wave, player, 0);
    expect(wave.leader?.boss?.intro).toBeGreaterThan(0);
    wave.enemies.length = 0;
    nextWave(wave, player);
    expect(wave.number).toBe(number + 1);
    expect(wave.routes.walls.length).toBeGreaterThan(0);
    expect(wave.pending).toBeGreaterThan(0);
  },
);
