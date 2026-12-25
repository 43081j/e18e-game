import { colors } from './palette.ts';
import type { WeaponSprites } from './weapon.ts';

export function drawPackage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  const size = 2 * radius + 1;
  const cell = Math.round((size - 2) / 3);
  const gap = size - cell * 2;
  x -= radius;
  y -= radius;
  ctx.fillStyle = colors.l;
  ctx.fillRect(x, y, cell, cell);
  ctx.fillRect(x + cell + 1, y, gap - 2, cell);
  ctx.fillRect(x + size - cell, y, cell, cell);
  ctx.fillRect(x + size - cell, y + cell + 1, cell, gap - 2);
  ctx.fillStyle = colors.g;
  ctx.fillRect(x + cell + 1, y + cell + 1, gap - 2, gap - 2);
  ctx.fillRect(x, y + size - cell, cell, cell);
  ctx.fillRect(x + cell + 1, y + size - cell, gap - 2, cell);
  ctx.fillRect(x + size - cell, y + size - cell, cell, cell);
}

export const pnpm: WeaponSprites = {
  right: {
    left: 0,
    top: -2,
    muzzleX: 17,
    muzzleY: 2,
    rows: [
      '...0000000......',
      '..0kl0l0l00000..',
      '..0leeeee0khhl00',
      '..0le0g0l0lllelg',
      '..0meeeee0eeeelg',
      '..0eg0g0g0000000',
      '..0550000550....',
      '.05400lg0540....',
      '..00.0le000.....',
      '.....000........',
    ],
  },
  down: {
    left: 0,
    top: 2,
    muzzleX: 5,
    muzzleY: 15,
    rows: [
      '..0000000..',
      '..0l0l0l0..',
      '.05eeeee50.',
      '.05e0g0l50.',
      '.04eeeee40.',
      '.00g0g0g00.',
      '..0000000..',
      '...0kle0...',
      '...0kle0...',
      '...0eee0...',
      '...0lll0...',
      '...00000...',
    ],
  },
  up: {
    left: 3,
    top: -11,
    muzzleX: 6,
    muzzleY: -13,
    rows: [
      '.00000.',
      '.0lll0.',
      '.0eee0.',
      '.0kle0.',
      '.0kle0.',
      '0000000',
      '0l0l0l0',
      '0eeeee0',
      '0e0g0l0',
      '0eeeee0',
      '0g0g0g0',
      '0000000',
      '..0550.',
      '..0540.',
      '...00..',
    ],
  },
  downRight: {
    left: 2,
    top: 1,
    muzzleX: 13,
    muzzleY: 12,
    rows: [
      '.000000....',
      '05l0l0l0...',
      '05eeeee0...',
      '00e0g0l0...',
      '.0eeeeek0..',
      '.0g0g0gkl0.',
      '..0000ell00',
      '...0550ee0l',
      '...05400el0',
      '....00..00.',
    ],
  },
  upRight: {
    left: 3,
    top: -8,
    muzzleX: 15,
    muzzleY: -9,
    rows: [
      '........00..',
      '.......0kl0.',
      '......0keel0',
      '..0000klee0.',
      '.0l0l0lle0..',
      '.0eeeee00...',
      '.0e0g0l0....',
      '.0eeeee0....',
      '.0g0g0g0....',
      '..00000.....',
      '..0550......',
      '..0540......',
      '...00.......',
    ],
  },
};
