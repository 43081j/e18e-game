import type { Enemy } from '../enemy.ts';
import { playerRadius, type Player } from '../player.ts';
import { floor } from '../room.ts';
import type { Wave } from '../waves.ts';
import type { BaseBoss } from './boss.ts';

export const nodeHealth = 80;
const nodeWindup = 0.7;
export const coughTime = 0.85;
export const dustRadius = 24;
export const dustLifetime = 3.4;

interface Dust {
  x: number;
  y: number;
  age: number;
}

type NodeAction = 'slam' | 'cough' | 'repair';
export const nodeActions: readonly NodeAction[] = [
  'slam',
  'cough',
  'slam',
  'repair',
];

export interface NodeBoss extends BaseBoss {
  name: 'Node.js 0.8';
  age: number;
  attack: number;
  remaining: number;
  angry: boolean;
  glassesTime: number;
  healed: number;
  dust?: Dust;
  readonly action: NodeAction;
}

export function createNodeBoss(): NodeBoss {
  return {
    name: 'Node.js 0.8',
    maxHealth: nodeHealth,
    intro: 1.3,
    age: 0,
    attack: 0,
    remaining: 2.4,
    angry: false,
    glassesTime: 0,
    healed: 0,
    get action() {
      return nodeActions[this.attack];
    },
    get windingUp() {
      return this.remaining <= nodeWindup;
    },
  };
}

function slam(node: Enemy, state: NodeBoss, wave: Wave, player: Player) {
  const count = state.angry ? 18 : 14;
  const aim = Math.atan2(player.y - node.y, player.x - node.x);
  for (let i = 0; i < count; i++) {
    const angle = aim + (2 * Math.PI * i) / count;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    wave.shots.push({
      x: node.x + dx * 16,
      y: node.y + dy * 16,
      dx,
      dy,
      radius: 3,
    });
  }
}

function summon(node: Enemy, wave: Wave, player: Player) {
  const left = floor.left + 16;
  const right = floor.right - 16;
  const sides = node.x < (left + right) / 2 ? [right, left] : [left, right];
  const top = floor.top + 16;
  const bottom = floor.bottom - 16;
  for (const y of [top, bottom]) {
    for (const x of sides) {
      if (
        Math.hypot(player.x - x, player.y - y) < 48 ||
        Math.hypot(node.x - x, node.y - y) < 64
      )
        continue;
      wave.spawnEnemy(x, y, 'polyfill');
      break;
    }
  }
}

function movePatches(
  node: Enemy,
  state: NodeBoss,
  enemies: Enemy[],
  seconds: number,
) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const patch = enemies[i];
    if (patch.kind !== 'polyfill') continue;
    const dx = node.x - patch.x;
    const dy = node.y - patch.y;
    const distance = Math.hypot(dx, dy);
    const travel = seconds * 50;
    if (!node.health || distance <= node.radius + patch.radius + travel) {
      enemies.splice(i, 1);
      if (node.health) {
        node.health = Math.min(state.maxHealth, node.health + 4);
        state.healed = 0.45;
      }
      continue;
    }
    patch.x += (dx / distance) * travel;
    patch.y += (dy / distance) * travel;
    patch.stride += seconds;
  }
}

export function updateNode(
  node: Enemy,
  state: NodeBoss,
  wave: Wave,
  player: Player,
  seconds: number,
  cleaned: boolean,
) {
  state.healed = Math.max(0, state.healed - seconds);
  movePatches(node, state, wave.enemies, seconds);
  if (!node.health) return undefined;
  state.age += seconds;
  if (node.health <= state.maxHealth / 3 && !state.angry) {
    state.angry = true;
    state.glassesTime = 0.65;
    state.remaining = Math.min(state.remaining, 1.5);
  }
  state.glassesTime = Math.max(0, state.glassesTime - seconds);
  if (state.dust) state.dust.age += seconds;
  state.remaining -= seconds;
  if (state.remaining <= 0) {
    if (!cleaned) {
      switch (state.action) {
        case 'slam':
          slam(node, state, wave, player);
          break;
        case 'cough':
          state.dust = {
            x: player.x,
            y: player.y,
            age: -coughTime - state.remaining,
          };
          break;
        case 'repair':
          summon(node, wave, player);
          break;
      }
    }
    state.attack = (state.attack + 1) % nodeActions.length;
    state.remaining += state.angry ? 1.55 : 2.35;
  }
  const dust = state.dust;
  if (!dust) return undefined;
  if (dust.age >= dustLifetime) state.dust = undefined;
  else if (
    dust.age >= 0 &&
    Math.hypot(player.x - dust.x, player.y - dust.y) <=
      dustRadius + playerRadius
  )
    return dust;
  return undefined;
}
