import {
  createCooper,
  drawBombRun,
  updateCooper,
  type Cooper,
} from './cooper.ts';
import { bombshell } from './sprites/cooper.ts';
import { splitBundle } from './bundle.ts';
import { damageEnemy, type Enemy } from './enemy.ts';
import type { Player } from './player.ts';
import { floor } from './room.ts';
import { rollPickup, type PickupDefinition } from './pickup.ts';
import { colors } from './sprites/palette.ts';
import { drawZorro, paw } from './sprites/zorro.ts';
import { createRich, drawRich, updateRich, type Rich } from './rich-harris.ts';
import { svelte } from './sprites/rich-harris.ts';
import type { Wave } from './waves.ts';

type Point = { x: number; y: number };
type Phase = 'enter' | 'crouch' | 'dash' | 'slash' | 'sit' | 'exit';
export type Contributor = Zorro | Rich | Cooper;
type Zorro = Point & {
  name: 'Zorro';
  phase: Phase;
  time: number;
  destination: Point;
  left: boolean;
  hit: Set<Enemy>;
  target?: Enemy;
};

const crossing = 0.34;
const dash = 0.16;

const visit = {
  firstWave: 3,
  chance: 0.15,
  lifetime: 10,
};

const svelteLogo: PickupDefinition = {
  ...visit,
  sprite: svelte,
  onCollect(wave, position) {
    wave.contributor = createRich(position, wave.routes.walls);
  },
};

export const zorroPaw: PickupDefinition = {
  ...visit,
  sprite: paw,
  onCollect(wave, destination) {
    const start = nearestEdge(destination);
    wave.contributor = {
      ...start,
      name: 'Zorro',
      phase: 'enter',
      time: 0,
      destination,
      left: destination.x < start.x,
      hit: new Set(),
    };
  },
};

const bombshellLogo: PickupDefinition = {
  ...visit,
  sprite: bombshell,
  onCollect(wave) {
    wave.contributor = createCooper();
  },
};

const visits = [zorroPaw, svelteLogo, bombshellLogo];

export function rollContributorPickup(wave: number) {
  if (wave < visit.firstWave) return undefined;
  return rollPickup(wave, visits[Math.floor(Math.random() * visits.length)]);
}

function nearestEdge({ x, y }: Point) {
  const distance = Math.min(
    x - floor.left,
    floor.right - x,
    y - floor.top,
    floor.bottom - y,
  );
  if (distance === x - floor.left) return { x: -16, y };
  if (distance === floor.right - x) return { x: 400, y };
  if (distance === y - floor.top) return { x, y: -16 };
  return { x, y: 240 };
}

function change(cat: Zorro, phase: Phase) {
  cat.phase = phase;
  cat.time = 0;
}

function move(cat: Zorro, seconds: number, duration: number) {
  const fraction = Math.min(1, seconds / (duration - cat.time + seconds));
  cat.x += (cat.destination.x - cat.x) * fraction;
  cat.y += (cat.destination.y - cat.y) * fraction;
  return cat.time >= duration;
}

function nearest(cat: Zorro, enemies: Enemy[]) {
  let best: Enemy | undefined;
  let distance = Infinity;
  for (const enemy of enemies) {
    if (enemy.invulnerable || cat.hit.has(enemy)) continue;
    const d = Math.hypot(enemy.x - cat.x, enemy.y - cat.y);
    if (d < distance) {
      best = enemy;
      distance = d;
    }
  }
  return best;
}

export function updateContributor(
  wave: Wave,
  player: Player,
  seconds: number,
  kills: Enemy[],
) {
  const visitor = wave.contributor;
  if (!visitor) return;
  if (visitor.name === 'Cooper') {
    if (updateCooper(visitor, wave, player, seconds, kills))
      wave.contributor = undefined;
    return;
  }
  if (visitor.name === 'Rich Harris') {
    if (updateRich(visitor, wave, player, seconds, kills))
      wave.contributor = undefined;
    return;
  }
  const cat = visitor;
  const { enemies } = wave;
  cat.time += seconds;
  switch (cat.phase) {
    case 'enter':
      if (move(cat, seconds, crossing)) change(cat, 'crouch');
      break;
    case 'crouch': {
      if (cat.time < 0.15) break;
      const target = nearest(cat, enemies);
      if (!target) {
        if (!wave.pending || cat.time >= 0.95) change(cat, 'sit');
        break;
      }
      cat.target = target;
      cat.destination = target;
      cat.left = target.x < cat.x;
      change(cat, 'dash');
      break;
    }
    case 'dash': {
      if (!move(cat, seconds, dash)) break;
      const target = cat.target!;
      const index = enemies.indexOf(target);
      if (index < 0) {
        change(cat, 'crouch');
        break;
      }
      cat.hit.add(target);
      damageEnemy(enemies, index, { damage: 3 }, kills);
      if (target.kind === 'bundle')
        splitBundle(target, enemies, player, wave.routes.walls);
      change(cat, 'slash');
      break;
    }
    case 'slash':
      if (cat.time >= 0.13)
        change(cat, cat.hit.size >= 5 || wave.cleared ? 'sit' : 'crouch');
      break;
    case 'sit':
      if (cat.time >= 0.76) {
        cat.destination = nearestEdge(cat);
        cat.left = cat.destination.x < cat.x;
        change(cat, 'exit');
      }
      break;
    case 'exit':
      if (move(cat, seconds, crossing)) wave.contributor = undefined;
  }
}

export function drawContributor(
  ctx: CanvasRenderingContext2D,
  visitor: Contributor | undefined,
) {
  if (!visitor) return;
  if (visitor.name === 'Rich Harris') {
    drawRich(ctx, visitor);
    return;
  }
  if (visitor.name === 'Cooper') {
    drawBombRun(ctx, visitor);
    return;
  }
  const cat = visitor;
  const { phase, time, left } = cat;
  const x = Math.round(cat.x);
  const y = Math.round(cat.y);
  const pose =
    phase === 'dash'
      ? 'leap'
      : phase === 'sit'
        ? 'sit'
        : phase === 'enter' || phase === 'exit'
          ? 'run'
          : 'crouch';
  const lift = phase === 'dash' ? Math.sin((Math.PI * time) / dash) * 12 : 0;
  drawZorro(ctx, x, y, left, time, pose, lift);
  if (phase === 'slash') {
    ctx.fillStyle = colors.h;
    for (let i = -6; i <= 6; i += 6) {
      for (let j = -8; j <= 8; j++)
        ctx.fillRect(x + i + (left ? -1 : 1) * (j + 13), y + 3 - j, 2, 1);
    }
  }
}
