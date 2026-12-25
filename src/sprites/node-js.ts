import {
  coughTime,
  dustLifetime,
  dustRadius,
  type NodeBoss,
} from '../bosses/node-js.ts';
import type { Enemy } from '../enemy.ts';
import { floor } from '../room.ts';
import { drawSprite } from './draw.ts';
import { colors, damageFlash } from './palette.ts';

const brow = [
  '..xxx..........xxx..',
  '.xhhhxxx....xxxhhhx.',
  'xxhhhhhhx..xhhhhhhxx',
  '...xxxxxx..xxxxxx...',
];
const glasses = [
  '..000000....000000..',
  '.0hfffff0..0hfffff0.',
  '00fhf0ff0000fh0fff00',
  '.0ff00ff0..0ff00ff0.',
  '.0ffffff0..0ffffff0.',
  '..000000....000000..',
];
const beard = [
  '0xx.....xxxx.....xx0',
  '0hx..xxhhhhhhxx..xh0',
  '0hhxxhhhhxxhhhhxxhh0',
  '0xhhhhhxx00xxhhhhhx0',
  '0xxhhxx000000xxhhxx0',
  '.0xxh0000000000hxx0.',
  '.0hhxxggxxxxggxxhh0.',
  '.0xhhxxhhhhhhxxhhx0.',
  '..0xhhxhhxxhhxhhx0..',
  '..0xxhhxhxxhxhhxx0..',
  '...0xhhxhxxhxhhx0...',
  '....0xhxhxxhxhx0....',
  '....0xxxhhhhxxx0....',
  '.....0xxhhxhxx0.....',
  '......0xhxxhx0......',
  '.......0xxxx0.......',
  '........0xx0........',
  '.........00.........',
];
const cane = [
  '..000000.',
  '.08777770',
  '087666670',
  '070000670',
  '000..0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0670',
  '.....0gg0',
  '.....0000',
];
const patch = [
  '.....00000.....',
  '....0hh8850....',
  '...0hh888550...',
  '..0hh88888550..',
  '.0hh8800088550.',
  '0hh8880q0888550',
  '0h88000q0008850',
  '0h880qqqqq08850',
  '0h88000q0008850',
  '0h88880q0888550',
  '.0h88800088550.',
  '..0h888888550..',
  '...0h8888550...',
  '....0h88550....',
  '.....00000.....',
];

export function drawPolyfill(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(x - 6, y + 5, 12, 3);
  drawSprite(
    ctx,
    patch,
    x - 7,
    y - 9 + Math.round(Math.sin(enemy.stride * 8) * 2),
    enemy.flash ? damageFlash : undefined,
  );
}

export function drawNode(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  state: NodeBoss,
) {
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  const step = Math.floor(enemy.stride / 4);
  const raised = state.windingUp && state.action === 'slam';
  const cough = state.windingUp && state.action === 'cough';
  ctx.save();
  ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
  function box(x: number, y: number, w: number, h: number, key: string) {
    ctx.fillStyle = tint ?? colors[key];
    ctx.fillRect(x, y, w, h);
  }
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-19, 15, 43, 6);
  for (const side of [-1, 1]) {
    const x = side * 9 - 4;
    const y = 13 + (side === 1 ? step : 1 - step) * 2;
    box(x, y, 9, 6, '0');
    box(x + 2, y + 1, 5, 3, 'D');
  }
  ctx.translate(0, step - 3 + (state.age % 3.2 > 2.4 ? 2 : 0));
  // Two faded green facets and a worn rim.
  for (let y = -21; y <= 21; y++) {
    const half = Math.min(18, (22 - Math.abs(y)) * 2);
    box(-half, y, 2 * half, 1, '0');
    if (half <= 2) continue;
    box(2 - half, y, half - 2, 1, 'E');
    box(0, y, half - 2, 1, 'D');
    if (y < 0) box(2 - half, y, 2, 1, 'F');
    if (half > 5) box(half - 4, y, 2, 1, 'E');
  }
  box(-11, -13, 4, 2, 'F');
  box(-6, -15, 2, 2, 'F');
  box(11, -10, 2, 3, 'E');
  drawSprite(ctx, beard, -10, 3, tint);
  if (!cough) box(-4, 8, 8, 1, 'x');
  if (state.angry) {
    drawSprite(
      ctx,
      [
        '000000....000000',
        '.0iiik0..0kiii0.',
        '..0kk00..00kk0..',
        '...000....000...',
      ],
      -8,
      -3,
      tint,
    );
    if (state.glassesTime > 0) {
      const t = 1 - state.glassesTime / 0.65;
      ctx.save();
      ctx.globalAlpha = 1 - t * t;
      drawSprite(
        ctx,
        glasses,
        -10 - Math.round(t * 25),
        Math.round(32 * t * t - 10 * t) - 4,
      );
      ctx.restore();
    }
  } else drawSprite(ctx, glasses, -10, -4, tint);
  drawSprite(ctx, brow, -10, cough ? -10 : -8, tint);
  box(-2, 0, 4, 4, 'D');
  box(-2, 1, 3, 2, 'F');
  const hand = raised ? -10 : 0;
  drawSprite(ctx, cane, 15, hand, tint);
  box(14, hand + 3, 7, 6, '0');
  box(15, hand + 4, 5, 3, 'F');
  box(15, hand + 7, 4, 1, 'E');
  if (raised) {
    box(20, -20, 3, 6, 'k');
    box(20, -13, 3, 2, 'm');
  }
  if (state.healed > 0 || (state.windingUp && state.action === 'repair')) {
    box(-2, -31, 3, 9, 'q');
    box(-5, -28, 9, 3, 'q');
  }
  ctx.restore();
}

export function drawDust(
  ctx: CanvasRenderingContext2D,
  node: Enemy,
  state: NodeBoss,
) {
  const dust = state.dust;
  if (!dust) return;
  const { x, y, age } = dust;
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    floor.left,
    floor.top,
    floor.right - floor.left,
    floor.bottom - floor.top,
  );
  ctx.clip();
  const warning = age < 0;
  ctx.fillStyle = warning ? colors.k : colors.m;
  for (let i = 0; i < 36; i++) {
    const angle = (i * Math.PI) / 18;
    ctx.fillRect(
      Math.round(x + Math.cos(angle) * dustRadius) - 1,
      Math.round(y + Math.sin(angle) * dustRadius) - 1,
      2,
      2,
    );
  }
  const t = warning ? 1 + age / coughTime : 1;
  const cx = node.x + (x - node.x) * t;
  const cy = node.y + (y - node.y) * t - 12 * Math.sin(Math.PI * t);
  ctx.globalAlpha = 0.55 * Math.min(1, (dustLifetime - age) * 2);
  for (let i = 0; i < 35; i++) {
    const angle = i * 2.4 + age * 0.5;
    const radius = (3 + t * 17) * Math.sqrt(i / 35);
    const px = Math.round(cx + radius * Math.cos(angle));
    const py = Math.round(cy + radius * Math.sin(angle));
    ctx.fillStyle = i % 2 ? colors.G : colors['6'];
    ctx.fillRect(px - 5, py - 4, 10, 8);
    ctx.fillStyle = colors['8'];
    ctx.fillRect(px - 3, py - 5, 6, 2);
  }
  ctx.restore();
}
