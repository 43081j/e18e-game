import type { Enemy } from './enemy.ts';

export const revivalTime = 3;

export interface DualLink {
  other: Enemy;
  remaining: number;
}

export function linkPackages(a: Enemy, b: Enemy) {
  a.dual = { other: b, remaining: 0 };
  b.dual = { other: a, remaining: 0 };
}
