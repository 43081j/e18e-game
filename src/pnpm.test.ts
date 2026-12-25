import { expect, test } from 'vitest';
import { catalogue, pnpmVersions } from './loadout.ts';
import { createPlayer } from './player.ts';
import { createWeapon, updateWeapon } from './weapon.ts';

function setup() {
  const weapon = createWeapon();
  weapon.gun = pnpmVersions[0];
  const player = createPlayer();
  player.x = 32;
  player.facing = { x: 1, y: 0 };
  function run(firing: boolean, frames: number, fps = 60) {
    for (let i = 0; i < frames; i++)
      updateWeapon(weapon, player, firing, 1 / fps);
  }
  return { weapon, run };
}

test.each([30, 60, 144])(
  'pnpm adds and rolls back versions at %i fps',
  (fps) => {
    const { weapon, run } = setup();
    for (let frame = 1; frame <= 4 * fps; frame++) {
      run(true, 1, fps);
      expect(weapon.pnpmVersion).toBe(
        Math.min(5, 1 + Math.floor((frame * 5) / (4 * fps))),
      );
    }
    for (let frame = 1; frame <= 5 * fps; frame++) {
      run(false, 1, fps);
      expect(weapon.pnpmVersion).toBe(
        Math.max(1, 5 - Math.floor((frame * 5) / (6 * fps))),
      );
    }
  },
);

test('short bursts interrupt upgrades and holstered pnpm recovers during other fire', () => {
  const { weapon, run } = setup();
  run(true, 47);
  run(false, 1);
  run(true, 47);
  expect(weapon.pnpmVersion).toBe(1);
  run(true, 49);
  expect(weapon.pnpmVersion).toBe(3);
  weapon.gun = catalogue[0];
  run(true, 71);
  expect(weapon.activeGun).toBe(catalogue[0]);
  expect(weapon.pnpmVersion).toBe(3);
  run(true, 1);
  weapon.gun = pnpmVersions[0];
  expect(weapon.activeGun).toBe(pnpmVersions[1]);
});

test.each([
  [1, 10, 1, 110, 320, 2],
  [2, 5, 2, 100, 320, 2],
  [3, 3, 3, 90, 320, 2],
  [4, 2, 3, 75, 110, 6],
  [5, 1, 5, 60, 110, 6],
])(
  'pnpm v%i fires its own volley and affects mobility',
  (version, rate, pellets, mobility, speed, radius) => {
    const { weapon, run } = setup();
    weapon.pnpmVersion = version;
    run(true, 1);
    expect(weapon.activeGun.mobility).toBe(mobility);
    expect(weapon.cooldown).toBeCloseTo(1 / rate);
    expect(weapon.shots).toHaveLength(pellets);
    expect(new Set(weapon.shots.map((shot) => shot.dy)).size).toBe(pellets);
    for (const shot of weapon.shots) {
      expect(shot.gun).toMatchObject({ speed, damage: 1 });
      expect(shot.radius).toBe(radius);
    }
  },
);

test('a version change leaves packages already in flight alone', () => {
  const { weapon, run } = setup();
  weapon.pnpmVersion = 3;
  run(true, 47);
  const shot = weapon.shots.find((s) => s.active && s.dy === 0)!;
  const x = shot.x;
  run(true, 1);
  expect(weapon.pnpmVersion).toBe(4);
  expect(shot.radius).toBe(2);
  expect(shot.x - x).toBeCloseTo(320 / 60);
});
