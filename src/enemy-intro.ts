import type { Enemy } from './enemy.ts';

export interface EnemyIntro {
  name: string;
  hint: string;
  touchHint?: string;
}

export const enemyIntros: Partial<Record<Enemy['kind'], EnemyIntro>> = {
  hallucination: {
    name: 'Hallucination',
    hint: 'Kill the starred one to erase copies.',
  },
  esm: {
    name: 'Dual Package',
    hint: 'Same package. Two instances. Kill both.',
  },
  dependency: {
    name: 'Dependency',
    hint: 'Face it and hold Space to fire.',
    touchHint: 'Face it and hold Fire to shoot.',
  },
  microdependency: {
    name: 'Microdependencies',
    hint: 'Small, fast and never alone.',
  },
  bundle: {
    name: 'Bundle',
    hint: 'Damage it and more packages spill out.',
  },
  chain: {
    name: 'Dependency Chain',
    hint: 'Break a link and the tail chases you.',
  },
  'ai-slop': {
    name: 'AI Slop',
    hint: 'Take it out before it grows.',
  },
  polyfill: {
    name: 'Polyfill',
    hint: 'Shoot it before it heals an enemy.',
  },
  malicious: {
    name: 'Malicious Package',
    hint: 'Faster near CVE. Lure it away.',
  },
};
