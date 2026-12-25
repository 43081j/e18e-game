import type { Enemy } from '../enemy.ts';
import type { Player } from '../player.ts';
import type { Wave } from '../waves.ts';
import { updateNode, type NodeBoss } from './node-js.ts';
import { updateFolder, type FolderBoss } from './node-modules.ts';

export interface BaseBoss {
  maxHealth: number;
  intro: number;
  readonly windingUp: boolean;
}

export type Boss = FolderBoss | NodeBoss;

export function updateBoss(
  leader: Enemy,
  boss: Boss,
  wave: Wave,
  player: Player,
  seconds: number,
  cleaned = false,
) {
  if (boss.name === 'Node.js')
    return updateNode(leader, boss, wave, player, seconds, cleaned);
  return updateFolder(leader, boss, wave, player, seconds, cleaned);
}
