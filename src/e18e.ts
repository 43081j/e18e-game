import { damageEnemy, type Enemy } from './enemy.ts';
import type { Loadout } from './loadout.ts';
import type { Player } from './player.ts';
import { drawSprite } from './sprites/draw.ts';
import { e18eLogo } from './sprites/e18e.ts';
import { colors } from './sprites/palette.ts';

export const e18ePrice = 500;
const duration = 0.42;

export function buyE18e(loadout: Loadout, saved: number) {
  if (loadout.e18e || saved - loadout.spent < e18ePrice) return false;
  loadout.spent += e18ePrice;
  loadout.e18e = true;
  return true;
}

export function useE18e(loadout: Loadout, enemies: Enemy[], player: Player) {
  if (!loadout.e18e || !enemies.length) return undefined;
  loadout.e18e = false;
  const packages: Enemy[] = [];
  const boss = enemies[0].boss;
  // Split one boss payout across the generators, carrying excess into the core.
  const factory = boss?.name === 'The Slop Factory' ? boss : undefined;
  const budget = factory ? Math.ceil(factory.maxHealth * 0.4) : 0;
  const share = (other: Enemy) => Math.max(budget / 2, budget - other.health);
  const left = factory
    ? Math.min(factory.left.health, share(factory.right))
    : 0;
  const right = factory
    ? Math.min(factory.right.health, share(factory.left))
    : 0;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    let damage = enemy.health;
    if (factory && enemy === factory.left) damage = left;
    else if (factory && enemy === factory.right) damage = right;
    else if (factory && enemy.boss === factory) damage = budget - left - right;
    else if (enemy.boss) damage = Math.ceil(enemy.boss.maxHealth * 0.4);
    if (!damage) continue;
    damageEnemy(enemies, i, { damage, bypassShield: true }, packages);
    if (enemy.boss?.name === 'CVE') enemy.boss.patches.length = 0;
    if (enemy.boss?.name === 'node_modules') enemy.boss.ring = undefined;
    if (enemy.boss?.name === 'Node.js 0.8') enemy.boss.dust = undefined;
  }
  // Pick the roomier side once so movement cannot flip the logo mid-effect.
  return {
    packages,
    remaining: duration,
    above: player.y >= 112,
  };
}

export type Cleanup = NonNullable<ReturnType<typeof useE18e>>;

// Pull the reclaimed pixels from each package into the backpack.
export function drawCleanup(
  ctx: CanvasRenderingContext2D,
  player: Player,
  cleanup: Cleanup,
) {
  const progress = 1 - cleanup.remaining / duration;
  ctx.save();
  for (const enemy of cleanup.packages) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    for (let i = 0; i < 9; i++) {
      const t = Math.max(0, Math.min(1, progress * 1.4 - i * 0.05));
      const spread = (1 - t) * (5 + 24 * Math.sin(t * Math.PI));
      const x = enemy.x + dx * t * t + ((i % 3) - 1) * spread;
      const y = enemy.y + dy * t * t + (Math.floor(i / 3) - 1) * spread;
      ctx.fillStyle = i % 2 ? colors.q : colors.f;
      ctx.globalAlpha = 1 - t * t;
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    }
  }
  // Leave room for the weapon and heat meter, and avoid the top HUD.
  const offset = 27 + Math.round(8 * progress);
  const top = cleanup.above ? -offset - e18eLogo.length : offset;
  ctx.globalAlpha = Math.min(1, (1 - progress) * 4);
  drawSprite(
    ctx,
    e18eLogo,
    Math.round(player.x) - Math.floor(e18eLogo[0].length / 2),
    Math.round(player.y) + top,
  );
  ctx.restore();
}
