import type { BombDrop } from './bomb.ts';
import { useE18e, type Cleanup } from './e18e.ts';
import type { Loadout } from './loadout.ts';
import type { Player } from './player.ts';
import type { Wave } from './waves.ts';
import { bomb } from './sprites/cooper.ts';
import { e18eLogo } from './sprites/e18e.ts';
import { shield, revert } from './sprites/items.ts';
import { colors } from './sprites/palette.ts';

export type ActiveItem = 'Bomb' | 'Revert' | 'e18e';
type ItemName = ActiveItem | 'Shield';
interface Item {
  name: ItemName;
  description: string;
  price: number;
  sprite: string[];
  color: string;
}

export const maxShield = 2;
export const items: readonly Item[] = [
  {
    name: 'Shield',
    description: 'Block two hits · Refill for 75 KB per hit',
    price: 75,
    sprite: shield,
    color: colors.f,
  },
  {
    name: 'Bomb',
    description: 'Drop a timed bomb · 6 area damage',
    price: 100,
    sprite: bomb,
    color: colors.b,
  },
  {
    name: 'Revert',
    description: 'Restore lost HP to its wave-start value',
    price: 125,
    sprite: revert,
    color: colors.d,
  },
  {
    name: 'e18e',
    description: 'Clear enemies and hit bosses for 40%',
    price: 500,
    sprite: e18eLogo,
    color: colors.q,
  },
];

export function itemPrice(item: Item, player: Player) {
  return item.name === 'Shield'
    ? (maxShield - player.shield) * item.price
    : item.price;
}

export function purchaseItem(
  loadout: Loadout,
  player: Player,
  item: Item,
  saved: number,
) {
  const cost = itemPrice(item, player);
  if (!cost || cost > saved - loadout.spent) return false;
  if (item.name === 'Shield') player.shield = maxShield;
  else {
    if (loadout.item) return false;
    loadout.item = item.name;
  }
  loadout.spent += cost;
  return true;
}

export type ItemEffect =
  | ({ kind: 'e18e' } & Cleanup)
  | ({ kind: 'Bomb' } & BombDrop)
  | { kind: 'Revert'; remaining: number };

export function useItem(
  loadout: Loadout,
  wave: Wave,
  player: Player,
  startingHealth: number,
): ItemEffect | undefined {
  if (wave.cleared) return;
  switch (loadout.item) {
    case 'e18e': {
      const effect = useE18e(loadout, wave.enemies, player);
      if (!effect) return;
      wave.shots.length = 0;
      return { kind: 'e18e', ...effect };
    }
    case 'Bomb':
      loadout.item = undefined;
      return {
        kind: 'Bomb',
        phase: 'fuse',
        x: Math.round(player.x),
        y: Math.round(player.y),
        time: 0,
      };
    case 'Revert':
      if (player.health >= startingHealth) return;
      player.health = startingHealth;
      loadout.item = undefined;
      return { kind: 'Revert', remaining: 0.45 };
  }
}
