import type { WeaponPose, WeaponSprites } from './weapon.ts';

export const pistol: WeaponSprites = {
  right: {
    left: 0,
    top: 0,
    muzzleX: 13,
    muzzleY: 2,
    rows: [
      '...0000000..',
      '..0hhhhgg000',
      '..0gffeg0ff0',
      '..0eeeeee000',
      '.05500550...',
      '0d540.00....',
      '.000........',
    ],
  },
  down: {
    left: 1,
    top: 3,
    muzzleX: 4,
    muzzleY: 12,
    rows: [
      '.00000.',
      '.0hgg0.',
      '050fe0.',
      '050fe0.',
      '.0hgg0.',
      '..0e0..',
      '..0f0..',
      '..000..',
    ],
  },
  up: {
    left: 4,
    top: -7,
    muzzleX: 6,
    muzzleY: -9,
    rows: [
      '.000.',
      '.0f0.',
      '.0e0.',
      '0hgg0',
      '0hfe0',
      '0hfe0',
      '0gee0',
      '.0e0.',
      '.0e0.',
      '0550.',
      '0540.',
      '.00..',
    ],
  },
  downRight: {
    left: 2,
    top: 2,
    muzzleX: 11,
    muzzleY: 10,
    rows: [
      '.000....',
      '05hg0...',
      '05hhg0..',
      '.0ehfg0.',
      '..0ee00.',
      '...00g00',
      '.....0f0',
      '.....000',
    ],
  },
  upRight: {
    left: 4,
    top: -4,
    muzzleX: 13,
    muzzleY: -5,
    rows: [
      '......000',
      '......0f0',
      '....00g00',
      '...0hg00.',
      '..0hfe0..',
      '.0hge0...',
      '.0ee0....',
      '0550.....',
      '0540.....',
      '.00......',
    ],
  },
};

export function pistolPose({ x, y }: { x: number; y: number }): WeaponPose {
  if (!y) return pistol.right;
  if (y < 0) return x ? pistol.upRight : pistol.up;
  return x ? pistol.downRight : pistol.down;
}
