import type { ActiveItem } from './items.ts';
import { esbuild } from './sprites/esbuild.ts';
import { knip } from './sprites/knip.ts';
import { pnpm } from './sprites/pnpm.ts';
import { rolldown } from './sprites/rolldown.ts';
import { vanillaJS } from './sprites/vanilla-js.ts';
import { vite } from './sprites/vite.ts';
import { webStandards } from './sprites/web-standards.ts';
import { webpack } from './sprites/webpack.ts';
import { colors } from './sprites/palette.ts';
import type { WeaponSprites } from './sprites/weapon.ts';

interface GunStats {
  name: string;
  project: string;
  sprites: WeaponSprites;
  color: string;
  effect?: string;
  description?: string;
  executeAt?: number;
  preferLowHealth?: boolean;
  longBarrel?: boolean;
  price: number;
  mobility: number;
  damage: number;
  rate: number;
}

export type ProjectileGun = GunStats & {
  speed: number;
  projectileStyle: 'standard' | 'tracer' | 'bundle' | 'v' | 'package';
  chain?: { targets: number; range: number };
  chargeTime?: number;
  showCooldown?: boolean;
  blastRadius?: number;
  radius?: number;
  recoil?: number;
  scatter?: { pellets: number; spreadDegrees: number };
};
export type Gun = ProjectileGun | (GunStats & { speed: 'instant' });

const pnpmBase: ProjectileGun = {
  sprites: pnpm,
  longBarrel: true,
  name: 'pnpm Cannon',
  project: 'pnpm',
  effect: 'Feature-rich',
  description: 'Now with built-in everything.',
  price: 200,
  mobility: 110,
  damage: 1,
  rate: 10,
  speed: 320,
  projectileStyle: 'package',
  color: colors.l,
};

export const pnpmVersions: readonly ProjectileGun[] = [
  pnpmBase,
  {
    ...pnpmBase,
    rate: 5,
    mobility: 100,
    scatter: { pellets: 2, spreadDegrees: 6 },
  },
  {
    ...pnpmBase,
    rate: 3,
    mobility: 90,
    scatter: { pellets: 3, spreadDegrees: 30 },
  },
  {
    ...pnpmBase,
    rate: 2,
    mobility: 75,
    speed: 110,
    radius: 6,
    scatter: { pellets: 3, spreadDegrees: 30 },
  },
  {
    ...pnpmBase,
    rate: 1,
    mobility: 60,
    speed: 110,
    radius: 6,
    scatter: { pellets: 5, spreadDegrees: 80 },
  },
];

// Prices in KB, mobility as a percentage of base movement speed.
export const catalogue: readonly Gun[] = [
  {
    sprites: vanillaJS,
    name: 'Vanilla Pistol',
    project: 'Vanilla JS',
    description: 'No dependencies. No surprises.',
    price: 0,
    mobility: 100,
    damage: 1,
    rate: 5,
    speed: 220,
    projectileStyle: 'standard',
    color: colors.f,
  },
  {
    sprites: vite,
    longBarrel: true,
    name: 'Vite SMG',
    project: 'Vite',
    effect: 'Rapid fire · +10% speed',
    description: 'Hot module replacement. Cold start optional.',
    price: 90,
    mobility: 110,
    damage: 1,
    rate: 8,
    speed: 300,
    projectileStyle: 'v',
    color: colors.d,
  },
  {
    sprites: knip,
    longBarrel: true,
    name: 'Knip Rifle',
    project: 'Knip',
    effect: 'Executes at 3 HP or less',
    description: "You weren't using that anyway.",
    price: 150,
    mobility: 95,
    damage: 2,
    rate: 1,
    speed: 700,
    showCooldown: true,
    recoil: 1,
    projectileStyle: 'tracer',
    color: colors.b,
    executeAt: 3,
    preferLowHealth: true,
  },
  {
    sprites: esbuild,
    longBarrel: true,
    name: 'esBeam',
    project: 'esbuild',
    effect: 'Piercing laser',
    description: 'No configuration necessary.',
    price: 300,
    mobility: 99,
    damage: 1,
    rate: 6,
    speed: 'instant',
    color: colors.l,
  },
  {
    sprites: rolldown,
    longBarrel: true,
    name: 'Rolldown Shotgun',
    project: 'Rolldown',
    effect: 'Auto shotgun · 5 pellets',
    description: 'Written in Rust. Please allow additional disk space.',
    price: 350,
    mobility: 75,
    damage: 1,
    rate: 3,
    speed: 280,
    projectileStyle: 'standard',
    color: colors.n,
    scatter: { pellets: 5, spreadDegrees: 40 },
    recoil: 2,
  },
  {
    sprites: webpack,
    longBarrel: true,
    name: 'Webpack Launcher',
    project: 'Webpack',
    effect: 'Explosive bundles',
    description: '98% emitting.',
    price: 250,
    mobility: 70,
    damage: 3,
    rate: 1,
    speed: 120,
    projectileStyle: 'bundle',
    color: colors.o,
    radius: 5,
    blastRadius: 40,
    chargeTime: 0.5,
  },
  {
    sprites: webStandards,
    longBarrel: true,
    name: 'W3C Arc',
    project: 'Web Standards',
    effect: 'Links up to 4 enemies',
    description: 'Consensus reached. No polyfills required.',
    price: 400,
    mobility: 100,
    damage: 1,
    rate: 4,
    speed: 360,
    projectileStyle: 'standard',
    color: colors.q,
    chain: { targets: 4, range: 64 },
  },
  pnpmVersions[0],
];

export function createLoadout() {
  return {
    owned: [catalogue[0]],
    slots: [catalogue[0]],
    active: 0,
    spent: 0,
    item: undefined as ActiveItem | undefined,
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
