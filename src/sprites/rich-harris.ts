import { colors } from './palette.ts';
import { drawSprite } from './draw.ts';

export const svelte = [
  '......00000..',
  '....00yyyyy0.',
  '..00yyyyyyyy0',
  '.0yyyyyhhhyy0',
  '0yyyyhhyyyhy0',
  '0yyhhyyyyyyy0',
  '0yyhyyyyyyy0.',
  '.0yyhhhhhyy0.',
  '.0yyyyyyyhyy0',
  '0yyyyyyyhhyy0',
  '0yhyyyhhyyyy0',
  '0yyhhhyyyyy0.',
  '0yyyyyyyy00..',
  '.0yyyyy00....',
  '..00000......',
];

const portrait = [
  '.......00000.........',
  '.....00BCCBB0000.....',
  '...00BCBBABBAACB00...',
  '..0ACBBAzzzAABBBBA0..',
  '..0BBAz4455444AzAB0..',
  '.0ABA45555555554zBA0.',
  '.0BAz45555555554zAB0.',
  '.0AAz45555555554zBA0.',
  '.0BAz45AA555AA54zAA0.',
  '.0Az445h05550h544zA0.',
  '0AAz445h05550h544zA0.',
  '.0zAzA555545555Az00..',
  '..0AzA455555554A0....',
  '..0z0AB5AAAAA5BA0....',
  '...0z0AAz444zAA0.....',
  '...0A0zABAABBAz0.....',
  '....00zABBBBBAz0.....',
  '.....000zABAz000.....',
  '....0ew40zzz04we0....',
  '...0ewww45554wwwe0...',
  '..0ewwwww454wwwwwe0..',
  '..0www0www4www0www0..',
  '..00000wwwwwww00000..',
  '..04550wwwwwww0......',
  '..04550wwwwwww0......',
  '..04440wwwwwww0......',
  '...000000000000......',
  '......0gg000gg0......',
  '......0ee0.0ee0......',
  '......0000.0000......',
];

export function drawThrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  left: boolean,
  time: number,
  released: boolean,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (left) ctx.scale(-1, 1);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-9, 6, 18, 3);
  const lift = released
    ? Math.max(0, time - 0.16) * 72
    : Math.max(0, 0.16 - time) * 72;
  ctx.translate(0, -Math.round(lift));
  ctx.globalAlpha = Math.max(0, 1 - lift / 12);
  drawSprite(ctx, portrait, -10, -22);
  if (released)
    drawSprite(ctx, ['000000', '455550', '444450', '000000'], 5, -1);
  else {
    const swing = Math.min(1, Math.max(0, (time - 0.32) / 0.13));
    const hand = Math.round(2 * swing);
    ctx.fillStyle = colors['0'];
    ctx.fillRect(5, 0, 6 + hand, 3);
    ctx.fillStyle = colors['4'];
    ctx.fillRect(5, 0, 5 + hand, 2);
    drawSprite(
      ctx,
      ['.00.', '0550', '0550', '0450', '0450', '0440', '.44.'],
      7 + hand,
      -5 + Math.round(swing * 2),
    );
    ctx.fillRect(7 + hand, 0, 1, 2);
    drawSprite(ctx, svelte, 9 + hand, -18 + Math.round(10 * swing));
  }
  ctx.restore();
}

// Sample the sprite on a pixel grid so diagonal frames stay sharp.
function rotatedLogo(angle: number) {
  const rows: string[] = [];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = -9; y <= 9; y++) {
    let row = '';
    for (let x = -9; x <= 9; x++) {
      row +=
        svelte[7 + Math.round(y * cos - x * sin)]?.[
          6 + Math.round(x * cos + y * sin)
        ] ?? '.';
    }
    rows.push(row);
  }
  return rows;
}
const frames = Array.from({ length: 24 }, (_, i) =>
  rotatedLogo((i * Math.PI) / 12),
);
export function drawLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
) {
  const frame = frames[Math.floor(time * 36) % frames.length];
  drawSprite(ctx, frame, Math.round(x) - 9, Math.round(y) - 9);
}
