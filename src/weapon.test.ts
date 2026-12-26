import { expect, test } from 'vitest';
import { catalogue } from './loadout.ts';
import { createEnemy } from './enemy.ts';
import { createPlayer, movePlayer } from './player.ts';
import { createWeapon, updateWeapon, weaponProgress } from './weapon.ts';

test('shots follow the last facing direction and keep it after a turn', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  movePlayer(player, new Set(['KeyD', 'KeyW']), 0.05);
  movePlayer(player, new Set(), 0.05);
  updateWeapon(weapon, player, true, 0.01);
  const shot = weapon.shots[0];
  const { x, y } = shot;
  movePlayer(player, new Set(['KeyS']), 0.05);
  updateWeapon(weapon, player, false, 0.05);
  expect(shot.x).toBeGreaterThan(x);
  expect(shot.x - x).toBeCloseTo(y - shot.y);
});

for (const name of ['Vanilla Pistol', 'Vite SMG']) {
  test.each([30, 60, 144])(
    `${name} maintains its fire rate at %i fps`,
    (fps) => {
      const player = createPlayer();
      player.x = 32;
      player.facing = { x: 1, y: 0 };
      const weapon = createWeapon();
      weapon.gun = catalogue.find((gun) => gun.name === name)!;
      for (let i = 0; i < fps; i++) updateWeapon(weapon, player, true, 1 / fps);
      expect(weapon.shots).toHaveLength(weapon.gun.rate);
      for (const shot of weapon.shots) expect(shot.active).toBe(true);
    },
  );
}

test('tapping respects cooldown and expired shots are reused', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  updateWeapon(weapon, player, true, 0.01);
  const shot = weapon.shots[0];
  updateWeapon(weapon, player, false, 0.01);
  updateWeapon(weapon, player, true, 0.01);
  expect(weapon.shots).toHaveLength(1);
  for (let i = 0; i < 10; i++) updateWeapon(weapon, player, false, 0.05);
  expect(shot.active).toBe(false);
  updateWeapon(weapon, player, true, 0.01);
  expect(weapon.shots[0]).toBe(shot);
  expect(shot.active).toBe(true);
});

test('aims from the muzzle and keeps the original trajectory when the target moves', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  const target = { x: player.x - 30, y: player.y + 60 };
  updateWeapon(weapon, player, true, 0, target);
  const shot = weapon.shots[0];
  const dx = target.x - shot.x;
  const dy = target.y - shot.y;
  const distance = Math.hypot(dx, dy);
  target.x += 60;
  updateWeapon(weapon, player, true, 0.05, target);
  expect(shot.dx).toBeCloseTo(dx / distance);
  expect(shot.dy).toBeCloseTo(dy / distance);
  expect(player.facing).toEqual({ x: 0, y: 1 });
});

test('a target exactly on the muzzle leaves the shot moving straight ahead', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  updateWeapon(weapon, player, true, 0);
  const muzzle = weapon.shots[0];
  const next = createWeapon();
  updateWeapon(next, player, true, 0, muzzle);
  expect(next.shots[0]).toMatchObject({ dx: 0, dy: 1, active: true });
});

test('three muzzle hits remove the enemy and consume each shot', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  const enemy = { ...createEnemy(), x: player.x, y: player.y + 15 };
  const enemies = [enemy];
  for (let remaining = 2; remaining >= 0; remaining--) {
    updateWeapon(weapon, player, true, 0, enemy, enemies);
    expect(enemy.health).toBe(remaining);
    expect(weapon.shots[0].active).toBe(false);
    expect(enemies.length).toBe(remaining ? 1 : 0);
    updateWeapon(weapon, player, false, 0.21, undefined, enemies);
  }
});

test('a fast shot hits the first body along its path and preserves survivor order', () => {
  const player = createPlayer();
  const weapon = createWeapon();
  updateWeapon(weapon, player, true, 0);
  const { x, y } = weapon.shots[0];
  const far = { ...createEnemy(), x, y: y + 32 };
  const near = { ...createEnemy(), x, y: y + 15, health: 1 };
  const miss = { ...createEnemy(), x: x + 10, y: y + 10 };
  const enemies = [far, near, miss];
  updateWeapon(weapon, player, false, 0.2, undefined, enemies);
  expect(enemies).toEqual([far, miss]);
  expect(weapon.shots[0].active).toBe(false);
  expect(far.health).toBe(3);
  expect(miss.health).toBe(3);
});

function laser() {
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'esBeam')!;
  return weapon;
}

test.each([30, 60, 144])(
  'esBeam deals six hits per second at %i fps',
  (fps) => {
    const player = createPlayer();
    const weapon = laser();
    const enemy = createEnemy(player.x, player.y + 50);
    enemy.health = 20;
    const enemies = [enemy];
    for (let i = 0; i < fps; i++)
      updateWeapon(weapon, player, true, 1 / fps, enemy, enemies);
    expect(enemy.health).toBe(14);
    expect(weapon.shots).toHaveLength(0);
  },
);

test('the beam pierces aligned dependencies and stops at cover', () => {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const weapon = laser();
  const enemies = [
    createEnemy(220, 122),
    createEnemy(245, 122),
    createEnemy(280, 122),
    createEnemy(230, 140),
  ];
  const walls = [{ left: 260, top: 100, right: 276, bottom: 148 }];
  updateWeapon(weapon, player, true, 0, undefined, enemies, walls);
  expect(enemies.map((e) => e.health)).toEqual([2, 2, 3, 3]);
  expect(weapon.beam.x + weapon.beam.length).toBe(260);
  for (let i = 0; i < 8; i++)
    updateWeapon(weapon, player, true, 0.05, undefined, enemies, walls);
  expect(enemies.map((e) => e.x)).toEqual([280, 230]);
});

test('the beam follows aim between ticks, disappears on release and cannot fire through a wall at the muzzle', () => {
  const player = createPlayer();
  const weapon = laser();
  updateWeapon(weapon, player, true, 0);
  expect(weapon.beam.y + weapon.beam.length).toBe(208);
  updateWeapon(weapon, player, true, 0.01, createEnemy(220, 160));
  expect(weapon.beam.dx).toBeGreaterThan(0);
  updateWeapon(weapon, player, false, 0.01);
  expect(weapon.beam.length).toBe(0);
  updateWeapon(
    weapon,
    player,
    true,
    0.01,
    undefined,
    [],
    [{ left: 170, right: 210, top: 130, bottom: 146 }],
  );
  expect(weapon.beam.length).toBe(0);
});

test.each([30, 60, 144])(
  'sustained laser fire locks for two seconds at %i fps',
  (fps) => {
    const player = createPlayer();
    const weapon = laser();
    const enemy = createEnemy(player.x, player.y + 50);
    enemy.health = 50;
    const enemies = [enemy];
    for (let i = 0; i < Math.ceil(1.9 * fps); i++)
      updateWeapon(weapon, player, true, 1 / fps, enemy, enemies);
    expect(weapon.overheated).toBe(true);
    expect(weapon.heat).toBe(1);
    expect(weapon.beam.length).toBe(0);
    expect(enemy.health).toBe(38);
    for (let i = 1; i < 2 * fps; i++)
      updateWeapon(weapon, player, true, 1 / fps, enemy, enemies);
    expect(weapon.overheated).toBe(true);
    expect(enemy.health).toBe(38);
    updateWeapon(weapon, player, true, 1 / fps, enemy, enemies);
    expect(weapon.overheated).toBe(false);
    expect(weapon.beam.length).toBeGreaterThan(0);
    expect(enemy.health).toBe(37);
  },
);

test('releasing the trigger cools the laser between bursts', () => {
  const player = createPlayer();
  const weapon = laser();
  for (let i = 0; i < 19; i++) updateWeapon(weapon, player, true, 0.05);
  expect(weapon.heat).toBeCloseTo(0.5);
  for (let i = 0; i < 10; i++) updateWeapon(weapon, player, false, 0.05);
  expect(weapon.heat).toBeCloseTo(0.25);
  updateWeapon(weapon, player, true, 0.05);
  expect(weapon.beam.length).toBeGreaterThan(0);
  for (let i = 0; i < 12; i++) updateWeapon(weapon, player, false, 0.05);
  expect(weapon.heat).toBe(0);
});

test('switching lets Vanilla Pistol fire while the laser remains locked', () => {
  const player = createPlayer();
  const weapon = laser();
  const gun = weapon.gun;
  for (let i = 0; i < 38; i++) updateWeapon(weapon, player, true, 0.05);
  weapon.gun = catalogue[0];
  updateWeapon(weapon, player, true, 0.05);
  expect(weapon.shots[0].active).toBe(true);
  expect(weapon.heat).toBeLessThan(1);
  weapon.gun = gun;
  updateWeapon(weapon, player, true, 0.05);
  expect(weapon.overheated).toBe(true);
  expect(weapon.beam.length).toBe(0);
});

function shotgun() {
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'Rolldown Shotgun')!;
  return weapon;
}

test('Rolldown Shotgun centres its five pellets on the target and kicks back once', () => {
  const weapon = shotgun();
  const player = createPlayer();
  const { x, y } = player;
  const target = createEnemy(x + 30, y + 70);
  updateWeapon(weapon, player, true, 0.02, target);
  expect(weapon.shots).toHaveLength(5);
  const centre = weapon.shots[2];
  const aim = Math.atan2(target.y - centre.y, target.x - centre.x);
  for (const [index, shot] of weapon.shots.entries()) {
    expect(shot.x).toBe(centre.x);
    expect(shot.y).toBe(centre.y);
    expect(Math.atan2(shot.dy, shot.dx) - aim).toBeCloseTo(
      ((index - 2) * Math.PI) / 18,
    );
  }
  expect(player.x).toBeCloseTo(x - 2 * centre.dx);
  expect(player.y).toBeCloseTo(y - 2 * centre.dy);
  expect(player.facing).toEqual({ x: 0, y: 1 });
});

test.each([30, 60, 144])(
  'automatic fire gives three volleys per second at %i fps',
  (fps) => {
    const player = createPlayer();
    const weapon = shotgun();
    const start = player.y;
    for (let i = 0; i < fps; i++) updateWeapon(weapon, player, true, 1 / fps);
    expect(player.y).toBeCloseTo(start - 6);
    expect(weapon.heat).toBe(0);
  },
);

test('the whole spread hits at point-blank range and recoil respects cover', () => {
  const player = createPlayer();
  const weapon = shotgun();
  const enemy = createEnemy(player.x, player.y + 15);
  enemy.health = 10;
  const walls = [{ left: 170, right: 210, top: 95, bottom: 111 }];
  updateWeapon(weapon, player, true, 0, enemy, [enemy], walls);
  expect(enemy.health).toBe(5);
  expect(player.y).toBe(119);
});

test('partial cover blocks only the pellets that cross it', () => {
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const weapon = shotgun();
  const walls = [{ left: 250, right: 266, top: 126, bottom: 174 }];
  updateWeapon(weapon, player, true, 0, undefined, [], walls);
  for (let i = 0; i < 5; i++)
    updateWeapon(weapon, player, false, 0.05, undefined, [], walls);
  expect(weapon.shots.map((shot) => shot.active)).toEqual([
    true,
    true,
    true,
    false,
    false,
  ]);
});

function sniper() {
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'Knip Rifle')!;
  return weapon;
}

test.each([
  [3, 0],
  [4, 2],
  [8, 6],
])('Knip Rifle hits a target at %i HP, leaving %i HP', (health, remaining) => {
  const weapon = sniper();
  const player = createPlayer();
  const target = createEnemy(player.x + 4, player.y + 56);
  target.health = health;
  const enemies = [target];
  updateWeapon(weapon, player, true, 0, target, enemies);
  expect(weapon.shots[0].active).toBe(true);
  updateWeapon(weapon, player, false, 0.05, undefined, enemies);
  expect(target.health).toBe(remaining);
  expect(enemies.length).toBe(remaining ? 1 : 0);
});

test.each([30, 60, 144])(
  'Knip Rifle fires immediately and recovers in one second at %i fps',
  (fps) => {
    const weapon = sniper();
    const player = createPlayer();
    const start = player.y;
    updateWeapon(weapon, player, true, 0);
    expect(player.y).toBe(start - 1);
    for (let i = 1; i < fps; i++) {
      updateWeapon(weapon, player, true, 1 / fps);
      expect(weaponProgress(weapon)).toBeCloseTo(i / fps);
      expect(player.y).toBe(start - 1);
    }
    updateWeapon(weapon, player, true, 1 / fps);
    expect(player.y).toBe(start - 2);
    expect(weaponProgress(weapon)).toBeCloseTo(0);
  },
);

test('Knip Rifle recovery and Webpack Launcher charge share progress but show opposite sides of firing', () => {
  const weapon = sniper();
  const player = createPlayer();
  updateWeapon(weapon, player, true, 0);
  updateWeapon(weapon, player, false, 0.5);
  expect(weaponProgress(weapon)).toBeCloseTo(0.5);
  updateWeapon(weapon, player, false, 0.5);
  expect(weaponProgress(weapon)).toBe(0);
  weapon.gun = catalogue.find((gun) => gun.name === 'Webpack Launcher')!;
  updateWeapon(weapon, player, true, 0.25);
  expect(weaponProgress(weapon)).toBeCloseTo(0.5);
  updateWeapon(weapon, player, false, 0.25);
  expect(weaponProgress(weapon)).toBe(0);
});

test('a Vanilla Pistol round reusing a Knip Rifle shot cannot execute a wounded dependency', () => {
  const weapon = createWeapon();
  const player = createPlayer();
  const dependency = createEnemy(player.x, player.y + 15);
  dependency.health = 2;
  weapon.gun = catalogue.find((gun) => gun.name === 'Knip Rifle')!;
  const enemies = [dependency];
  updateWeapon(weapon, player, true, 0, dependency, enemies);
  expect(enemies).toHaveLength(0);
  const other = createEnemy(dependency.x, dependency.y);
  other.health = 2;
  weapon.gun = catalogue[0];
  updateWeapon(weapon, player, false, 1);
  updateWeapon(weapon, player, true, 0, other, [other]);
  expect(weapon.shots).toHaveLength(1);
  expect(other.health).toBe(1);
});

test('a round misses a grazing microdependency and kills the one behind it', () => {
  const weapon = createWeapon();
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const near = createEnemy(228, player.y + 10, 'microdependency');
  const direct = createEnemy(252, player.y + 2, 'microdependency');
  const enemies = [near, direct];
  updateWeapon(weapon, player, true, 0, undefined, enemies);
  for (let i = 0; i < 4; i++)
    updateWeapon(weapon, player, false, 0.05, undefined, enemies);
  expect(enemies).toEqual([near]);
  expect(weapon.kills).toEqual([direct]);
});

test('a laser counts each microdependency kill and misses a smaller target off-axis', () => {
  const weapon = createWeapon();
  weapon.gun = catalogue.find((gun) => gun.name === 'esBeam')!;
  const player = createPlayer();
  player.facing = { x: 1, y: 0 };
  const near = createEnemy(228, player.y + 8, 'microdependency');
  const large = createEnemy(246, player.y + 8);
  const enemies = [
    near,
    large,
    createEnemy(268, player.y + 2, 'microdependency'),
    createEnemy(290, player.y + 2, 'microdependency'),
  ];
  updateWeapon(weapon, player, true, 0, undefined, enemies);
  expect(enemies).toEqual([near, large]);
  expect(large.health).toBe(2);
  expect(weapon.kills).toHaveLength(2);
});
