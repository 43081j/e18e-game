import { drawSprite } from './draw.ts';

export const paw = [
  '....00.00....',
  '.0.0hh0hh0.0.',
  '0h00hb0bh00h0',
  '0hb0bb0bb0bh0',
  '0bb0000000bb0',
  '.00.0hhh0.00.',
  '...0hhbbb0...',
  '..0hhbbbbb0..',
  '.0hbbbbbbbb0.',
  '.0bbbbbbbbb0.',
  '.0abbbaaabb0.',
  '..0000..000..',
];

// White blaze, black mask, amber eyes and pink ears.
const face = [
  '.0...........0.',
  '.w0.........0w.',
  '.wb0.......0bw.',
  '.w5w000h000w5w.',
  '.w5000hhh0005w.',
  '.00000hhh00000.',
  '0w0800hhh0080w0',
  '000l70hhh07l000',
  '00ww0hhhhh0ww00',
  'gghhhhbbbhhhhgg',
  '.hhhhh0b0hhhhh.',
  'gg.hhhhhhhhh.gg',
  '....xhhhhhx....',
];

const content = [
  ...face.slice(0, 6),
  '0ww000hhh000ww0',
  '00xxx0hhh0xxx00',
  ...face.slice(8),
];

const sitting = [
  '....000hhh00...',
  '...0w0hhhhh00..',
  '..0ww0hhhhh0w0.',
  '..0w00xhhhh0w0.',
  '.0ww00xhhhh000.',
  '.0ww00xhhxh000.',
  '.0ww0xh00xh000.',
  '..000hh00hh00..',
  '...0xhh0xhh0...',
];

const running = [
  [
    '.....0000000000....',
    '...0wwwwww0000hh0..',
    '..0wwww000000hhhh0.',
    '..0w0000000xhhhhh0.',
    '..00000xxhhhhhxx0..',
    '..0x00....0000h0...',
    '.0h00.......0xh....',
    '0hh0........0hh0...',
  ],
  [
    '......0000000......',
    '....0wwwww00000....',
    '...0www00000000h0..',
    '...0w0000000xhhhh0.',
    '...00000xxhhhhhh0..',
    '....000xxh00hh00...',
    '......0hh00xh0.....',
    '......0hh0hh0......',
  ],
  [
    '...0000000000000...',
    '..0wwwwww000000h0..',
    '.0www00000000hhhh0.',
    '.00000000xxhhhhhh0.',
    '000000xxhhhhh00000.',
    '000.........00000hh',
    '.................hh',
    '...................',
  ],
];

const tail = [
  'hh.......',
  '0h.......',
  '0w.......',
  '.0w......',
  '.00w.....',
  '..0000000',
  '....00000',
];

export function drawZorro(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  left: boolean,
  time: number,
  pose: 'run' | 'crouch' | 'leap' | 'sit',
  lift: number,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (left) ctx.scale(-1, 1);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-8, 4, 16, 3);
  ctx.translate(0, -Math.round(lift));
  if (pose === 'sit') {
    const lick = time > 0.16 && time < 0.63;
    drawSprite(ctx, tail, -12, -4 + Math.round(Math.sin(time * 10)));
    drawSprite(ctx, sitting, -7, -4);
    drawSprite(ctx, lick ? content : face, -7, -16 + (lick ? 2 : 0));
    if (lick) {
      drawSprite(ctx, ['0hh0', '0hh0', '.0xx0', '..0hh', '...0h'], 1, -4);
      if (Math.sin(time * 32) > 0) drawSprite(ctx, ['bb', 'ab'], 0, -4);
    }
  } else {
    const frame = Math.floor(time * 16) % 4;
    const leap = pose === 'leap';
    const crouch = pose === 'crouch';
    const step = leap ? 2 : crouch ? 1 : frame === 3 ? 1 : frame;
    const bob = crouch ? 2 : step === 1 ? 1 : 0;
    drawSprite(ctx, tail, -15, -7 + bob);
    drawSprite(ctx, running[step], -9, -3 + bob);
    if (leap) drawSprite(ctx, ['hh00', 'hhh0'], -12, 1);
    drawSprite(ctx, face, -1, -13 + bob);
  }
  ctx.restore();
}
