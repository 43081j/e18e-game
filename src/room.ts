import type { Wall } from './walls.ts';

export const floor = { left: 16, top: 32, right: 368, bottom: 208 };

const shadow = '#151520';
const steel = '#44475a';
const edge = '#6272a4';
const panel = '#333546';
const recess = '#21222c';
const cyan = '#8be9fd';
const glow = '#457b99';
const racks = [32, 56, 120, 144, 216, 240, 304, 328];

export function drawRoom(
  ctx: OffscreenCanvasRenderingContext2D,
  walls: readonly Wall[],
): void {
  function box(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  box(0, 0, 384, 224, shadow);
  // Raised floor panels
  box(16, 32, 352, 176, '#20212d');
  for (let y = 32; y < 208; y += 16) {
    for (let x = 16; x < 368; x += 16) {
      const light = (x + y) % 32 === 0;
      box(x, y, 15, 15, light ? '#2c2e3c' : '#282a36');
      box(x, y, 15, 1, '#363848');
      box(x + 1, y + 1, 1, 1, steel);
      box(x + 13, y + 13, 1, 1, '#20212d');
    }
  }
  // Stencilled package
  for (let i = 0; i < 16; i++) {
    for (const x of [191 - i, 192 + i]) {
      const rise = Math.floor(i / 2);
      box(x, 102 + rise, 1, 2, steel);
      box(x, 118 - rise, 1, 2, steel);
      box(x, 136 - rise, 1, 2, steel);
    }
    box(184 + i, 106 + Math.floor(i / 2), 2, 2, steel);
  }
  for (const x of [176, 191, 206]) box(x, x === 191 ? 119 : 110, 2, 19, steel);
  box(16, 32, 352, 8, '#10101b55');
  box(16, 32, 352, 3, '#10101b77');

  // Back wall and recessed server cabinets
  for (let x = 0; x < 384; x += 16) {
    box(x + 1, 2, 14, 26, steel);
    box(x + 1, 2, 14, 2, edge);
    box(x + 1, 7, 14, 20, recess);
    box(x + 2, 8, 2, 18, panel);
    box(x + 1, 210, 14, 12, steel);
    box(x + 1, 210, 14, 2, edge);
    box(x + 1, 217, 14, 5, recess);
  }
  for (const x of racks) {
    box(x, 5, 24, 26, shadow);
    for (let y = 7; y < 30; y += 6) {
      box(x + 2, y, 20, 4, steel);
      box(x + 3, y + 1, 11, 2, shadow);
      box(x + 19, y + 1, 2, 1, '#50fa7b');
    }
  }
  for (const x of [80, 264]) {
    box(x, 4, 40, 26, shadow);
    for (let y = 8; y < 28; y += 4) {
      box(x + 3, y, 34, 2, steel);
      box(x + 3, y, 34, 1, edge);
    }
    box(x + 5, 4, 30, 2, cyan);
    box(x + 5, 6, 30, 2, glow);
  }
  // Split blast door
  box(168, 2, 48, 30, shadow);
  for (const x of [172, 193]) {
    box(x, 8, 19, 23, steel);
    box(x, 8, 19, 2, edge);
    box(x + 3, 13, 13, 15, panel);
    box(x + 6, 15, 7, 2, shadow);
  }
  box(182, 3, 20, 2, '#ff79c6');

  for (const x of [0, 368]) {
    for (let y = 16; y < 208; y += 16) {
      box(x + 2, y, 12, 15, steel);
      box(x + 2, y, 12, 1, edge);
      box(x + 5, y + 2, 6, 11, shadow);
      box(x + 6, y + 2, 2, 11, panel);
    }
    for (const y of [56, 160]) {
      box(x + 4, y, 8, 24, shadow);
      box(x + 6, y + 2, 4, 20, glow);
      box(x + 7, y + 2, 2, 20, cyan);
    }
  }
  for (const x of [16, 336]) {
    for (const y of [32, 204]) {
      box(x, y, 32, 4, shadow);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++)
          box(x + 8 * i + j, y + 3 - j, 4, 1, '#ffb86c');
      }
    }
  }

  // Low server partitions, with a recessed vent on each panel.
  for (const { left, top, right, bottom } of walls) {
    box(left + 2, top + 4, right - left, bottom - top, '#10101988');
    box(left, top, right - left, bottom - top, shadow);
    for (let y = top; y < bottom; y += 16) {
      for (let x = left; x < right; x += 16) {
        box(x + 1, y + 1, 14, 14, steel);
        box(x + 1, y + 1, 14, 2, edge);
        box(x + 1, y + 11, 14, 4, recess);
        box(x + 3, y + 4, 10, 6, panel);
        for (let i = 4; i < 13; i += 2) box(x + i, y + 5, 1, 4, shadow);
        box(x + 3, y + 12, 6, 1, edge);
        box(x + 11, y + 12, 2, 1, '#ffb86c');
      }
    }
  }
}

// Only the LEDs change between frames.
export function drawLights(ctx: CanvasRenderingContext2D, time: number): void {
  const tick = Math.floor(time / 240);
  for (let i = 0; i < racks.length; i++) {
    const x = racks[i];
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = (tick + i * 3 + row * 2) % 7 < 2 ? '#bd93f9' : recess;
      ctx.fillRect(x + 16, 8 + row * 6, 2, 1);
    }
  }
}
