import { esbuild } from './sprites/esbuild.ts';
import { knip } from './sprites/knip.ts';
import { pistol } from './sprites/pistol.ts';
import { rolldown } from './sprites/rolldown.ts';
import { webpack } from './sprites/webpack.ts';
import { colors } from './sprites/palette.ts';
import type { WeaponSprites } from './sprites/weapon.ts';

interface GunStats {
  name: string;
  sprites: WeaponSprites;
  color: string;
  effect?: string;
  description?: string;
  executeAt?: number;
  preferLowHealth?: boolean;
  longBarrel?: boolean;
  price: number;
  size: number;
  damage: number;
  rate: number;
}

export type ProjectileGun = GunStats & {
  speed: number;
  projectileStyle: 'standard' | 'tracer' | 'bundle';
  chargeTime?: number;
  blastRadius?: number;
  radius?: number;
  scatter?: { pellets: number; spreadDegrees: number; recoil: number };
};
export type Gun = ProjectileGun | (GunStats & { speed: 'instant' });

// Provisional values for testing the shop. Prices in KB, install sizes in MB.
export const catalogue: readonly Gun[] = [
  {
    sprites: pistol,
    name: 'Pistol',
    price: 0,
    size: 0,
    damage: 1,
    rate: 5,
    speed: 220,
    projectileStyle: 'standard',
    color: colors.f,
  },
  {
    sprites: pistol,
    name: 'Repeater',
    price: 40,
    size: 30,
    damage: 1,
    rate: 8,
    speed: 220,
    projectileStyle: 'standard',
    color: colors.b,
  },
  {
    sprites: knip,
    longBarrel: true,
    name: 'Knip',
    effect: 'Executes at 2 HP or less',
    description: "You weren't using that anyway.",
    price: 150,
    size: 25,
    damage: 1,
    rate: 3,
    speed: 540,
    projectileStyle: 'tracer',
    color: colors.b,
    executeAt: 2,
    preferLowHealth: true,
  },
  {
    sprites: esbuild,
    longBarrel: true,
    name: 'esbuild',
    effect: 'Piercing laser',
    description: 'No configuration necessary.',
    price: 300,
    size: 5,
    damage: 1,
    rate: 6,
    speed: 'instant',
    color: colors.l,
  },
  {
    sprites: rolldown,
    longBarrel: true,
    name: 'Rolldown',
    effect: 'Auto shotgun · 5 pellets',
    description: 'Written in Rust. Please allow additional disk space.',
    price: 350,
    size: 125,
    damage: 1,
    rate: 3,
    speed: 280,
    projectileStyle: 'standard',
    color: colors.n,
    scatter: { pellets: 5, spreadDegrees: 40, recoil: 2 },
  },
  {
    sprites: webpack,
    longBarrel: true,
    name: 'Webpack',
    effect: 'Explosive bundles',
    description: '98% emitting.',
    price: 250,
    size: 150,
    damage: 3,
    rate: 1,
    speed: 120,
    projectileStyle: 'bundle',
    color: colors.o,
    radius: 5,
    blastRadius: 40,
    chargeTime: 0.5,
  },
];

export function createLoadout() {
  return {
    owned: [catalogue[0]],
    slots: [catalogue[0]],
    active: 0,
    spent: 0,
    offers: [] as Gun[],
  };
}

export type Loadout = ReturnType<typeof createLoadout>;

export function rollOffers(loadout: Loadout) {
  const pool = catalogue.filter((gun) => !loadout.owned.includes(gun));
  loadout.offers = [];
  while (pool.length && loadout.offers.length < 3) {
    const index = Math.floor(Math.random() * pool.length);
    loadout.offers.push(pool.splice(index, 1)[0]);
  }
}

export function equip(loadout: Loadout, slot: number, gun: Gun) {
  if (!loadout.owned.includes(gun) || !loadout.slots[slot]) return;
  const other = 1 - slot;
  if (loadout.slots[other] === gun) loadout.slots[other] = loadout.slots[slot];
  loadout.slots[slot] = gun;
  loadout.active = slot;
}

export function purchase(loadout: Loadout, gun: Gun, saved: number) {
  if (
    !loadout.offers.includes(gun) ||
    loadout.owned.includes(gun) ||
    gun.price > saved - loadout.spent
  )
    return false;
  loadout.spent += gun.price;
  loadout.owned.push(gun);
  if (loadout.slots.length === 1) {
    loadout.slots.push(gun);
    loadout.active = 1;
  } else {
    equip(loadout, loadout.active, gun);
  }
  return true;
}

export function slowdown(gun: Gun) {
  return Math.min(30, gun.size / 5);
}
