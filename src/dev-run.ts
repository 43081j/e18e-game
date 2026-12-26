import { catalogue } from './loadout.ts';
import { maxHealth } from './player.ts';

// Wave plans grow with the wave number. Bound manual URL input before planning.
export const maxTestWave = 1000;

export function readSetup(params: URLSearchParams) {
  const wave = Number(params.get('wave'));
  if (!Number.isInteger(wave) || wave < 1 || wave > maxTestWave)
    return undefined;
  const health = Number(params.get('health'));
  const weapon = params.get('weapon')?.toLowerCase();
  return {
    wave,
    health:
      Number.isInteger(health) && health >= 1 && health <= maxHealth
        ? health
        : maxHealth,
    gun:
      catalogue.find(
        (gun) =>
          gun.name.toLowerCase() === weapon ||
          gun.project.toLowerCase() === weapon,
      ) ?? catalogue[0],
  };
}
