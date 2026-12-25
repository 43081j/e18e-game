export const folderHealth = 50;
export const folderRadius = 26;
export const windup = 0.85;
export const slamInterval = 4.8;
export const installInterval = 3.8;

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  crossed: boolean;
}

export function createFolderBoss() {
  return {
    name: 'node_modules',
    maxHealth: folderHealth,
    intro: 1.3,
    stage: 0,
    slam: 3,
    install: installInterval,
    installs: 0,
    ring: undefined as Shockwave | undefined,
    get windingUp() {
      return this.slam <= windup;
    },
  };
}

export type Boss = ReturnType<typeof createFolderBoss>;
