import { drawSprite } from './draw.ts';
import { colors } from './palette.ts';

export const bombshell = [
  '00000000000000000',
  '0HHHHHHHHHHHHHHH0',
  '0HHHHHHHHHHHHHHH0',
  '0HHHHHHHHHHHHHHH0',
  '0HHHHHHHHHHHHHHH0',
  '0HHHhhhHHHHHHHHH0',
  '0HHhhhhhHHHHhHHH0',
  '0HhhhhhhhHhHhHhH0',
  '0HhhhhhhhHHhhhHH0',
  '0HhhhhhhhHHhHhHH0',
  '0HHhhhhhHHhHHHhH0',
  '0HHHhhhHHHHHHHHH0',
  '0HHHHHHHHHHHHHHH0',
  '0HHHHHHHHHHHHHHH0',
  '0HHHHHHHHHHHHHHH0',
  '0IIIIIIIIIIIIIII0',
  '00000000000000000',
];

const cooper = [
  '.....00000.000...........',
  '....0bbHHH0bHH0..........',
  '...0bHHHHHHHHIH0.........',
  '...0bHHHHIHHHIH0.........',
  '...0HHHHIIIII00..........',
  '..0bHHII00000............',
  '..0HHI00hhhhh00...00.....',
  '..0HI0hhhhhhhhh0.0bH000..',
  '.0i00hhhhhhhhhh000HH0bH0.',
  '.0ihhhh0000hhh0ef00HbHH0.',
  '.0iih00iii30h0eoff0HHI0.0',
  '.00i0iii00i0h0efof0HI0Hb0',
  '07700ii0h0i0h0eoff0IIHHH0',
  '0mm770i000i0hh0eo0x0IIHI0',
  '077660iiii0hhhh00hhx00I0.',
  '.0000iiiii0hhhhhhhhhxx0..',
  '..0h000000hhhhhhhhhhxx0..',
  '..0hhhhhhhhhhhhhhhhhhxx0.',
  '..0hhhhhhhhhhhhhhhhhhxx0.',
  '..0hhhhhhhhhhhhhhhhhxxx0.',
  '..0hhhhhhhhhhhhhhhhxxxx0.',
  '..0xhhhhhhhhhhhhhhxxxx0..',
  '...0xhhhhhhhhhhhxxxxx0...',
  '....0xxhhhhhhxxxxxxx0....',
  '.....00xxxxxxxxxxx00.....',
  '.......00000000000.......',
  '........070...070........',
  '.......0770..0770........',
  '.....007770007770........',
  '.....077670776760........',
  '......0000000000.........',
];

const wings = [
  [
    '......0000',
    '....00hhh0',
    '..00hhhhx0',
    '.0hhhhhxx0',
    '0hhhhhx00.',
    '0hhhxxx0..',
    '0hhxx00...',
    '.0000.....',
  ],
  [
    '.000000...',
    '0hhhhhh000',
    '0hhhhhhhh0',
    '0hhhhhhxx0',
    '.0hhhxxxx0',
    '..0000000.',
  ],
  [
    '.0000.....',
    '0hhhh00...',
    '0hhhhhh0..',
    '0hhhhhhx0.',
    '.0hhhhxx0.',
    '..0hhxxx0.',
    '...00xxx0.',
    '.....000..',
  ],
];

export function drawCooper(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  left: boolean,
  frame: number,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (!left) ctx.scale(-1, 1);
  drawSprite(ctx, cooper, -12, -15);
  drawSprite(ctx, wings[frame], 3, frame === 0 ? -4 : 1);
  ctx.restore();
}

export const bomb = [
  '.....00000.....',
  '....0ggggg0....',
  '...000000000...',
  '..0ggwwwwwee0..',
  '.0ghhwwwwwwwe0.',
  '.0ghwwwwwwwww0.',
  '0gwwwHHwHwwww00',
  '0ewwHwHHHwHww00',
  '0ewwwHHHHHwww00',
  '0ewwwwHwHwwww00',
  '.0wwwHwwwHww00.',
  '.0ewwwwwwww000.',
  '..00ewwwwe000..',
  '....0000000....',
];

export function drawBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fuse: number,
) {
  const length = Math.ceil(6 * fuse);
  ctx.fillStyle = colors['7'];
  for (let i = 0; i < length; i++)
    ctx.fillRect(x + i, y - 7 - Math.ceil(i / 2), 2, 2);
  const flash = fuse < 0.5 && Math.floor(fuse * 16) % 2 === 0;
  drawSprite(ctx, bomb, x - 7, y - 6, flash ? colors.b : undefined);
  const sx = x + length;
  const sy = y - 7 - Math.ceil(length / 2);
  ctx.fillStyle = colors.n;
  ctx.fillRect(sx - 1, sy - 1, 3, 3);
  ctx.fillStyle = colors.k;
  const spark = (Math.floor(fuse * 20) % 2) + 2;
  ctx.fillRect(sx - spark, sy, 2 * spark + 1, 1);
  ctx.fillRect(sx, sy - spark, 1, 2 * spark + 1);
}
