import {
  createFolderBoss,
  folderHealth,
  folderRadius,
} from './bosses/node-modules.ts';
import type { Boss } from './bosses/boss.ts';
import {
  coreHealth,
  generatorHealth,
  generatorOffset,
  createFactoryBoss,
} from './bosses/slop-factory.ts';
import { drawFactory } from './sprites/slop-factory.ts';
import { createCveBoss, cveHealth } from './bosses/cve.ts';
import { drawCve, infectedShell, maliciousShell } from './sprites/cve.ts';
import { createNodeBoss, nodeHealth } from './bosses/node-js.ts';
import { drawNode, drawPolyfill } from './sprites/node-js.ts';
import { drawFolder } from './sprites/node-modules.ts';
import { createSlop, growSlop, drawSlop, stages } from './ai-slop.ts';
import { followLink, type Link } from './dependency-chain.ts';
import { waypoint, widerRoutes, type Routes } from './walls.ts';
import { playerRadius, type Player } from './player.ts';
import { floor } from './room.ts';
import { colors, damageFlash } from './sprites/palette.ts';
import { drawSprite } from './sprites/draw.ts';
import { drawHallucination } from './sprites/hallucination.ts';
import * as bundle from './sprites/bundle.ts';
import * as chain from './sprites/dependency-chain.ts';
import { revivalTime, type DualLink } from './dual-package.ts';
import { esm, commonJS } from './sprites/dual-package.ts';
import * as dependency from './sprites/dependency.ts';
import * as microdependency from './sprites/microdependency.ts';

export const bundleRadius = 11;
export const bundleHealth = 8;
const types = {
  hallucination: { health: 6, speed: 32, radius: 7, sprites: undefined },
  illusion: { health: 1, speed: 44, radius: 7, sprites: undefined },
  esm: { health: 3, speed: 42, radius: 7, sprites: esm },
  commonjs: { health: 3, speed: 36, radius: 7, sprites: commonJS },
  factory: { health: coreHealth, speed: 0, radius: 22, sprites: undefined },
  generator: {
    health: generatorHealth,
    speed: 0,
    radius: 17,
    sprites: undefined,
  },
  cve: { health: cveHealth, speed: 23, radius: 20, sprites: undefined },
  malicious: { health: 3, speed: 36, radius: 7, sprites: dependency },
  node: { health: nodeHealth, speed: 19, radius: 21, sprites: undefined },
  polyfill: { health: 2, speed: 0, radius: 7, sprites: undefined },
  node_modules: {
    health: folderHealth,
    speed: 15,
    radius: folderRadius,
    sprites: undefined,
  },
  'ai-slop': {
    health: 2,
    speed: stages[0].speed,
    radius: stages[0].radius,
    sprites: undefined,
  },
  chain: { health: 1, speed: 48, radius: 5, sprites: chain },
  bundle: {
    health: bundleHealth,
    speed: 22,
    radius: bundleRadius,
    sprites: bundle,
  },
  dependency: { health: 3, speed: 36, radius: 7, sprites: dependency },
  microdependency: {
    health: 1,
    speed: 64,
    radius: 5,
    sprites: microdependency,
  },
};

const contactTolerance = 1e-6;
const firingDistance = 88;

function createBoss(
  kind: keyof typeof types,
  x: number,
  y: number,
): Boss | undefined {
  switch (kind) {
    case 'node_modules':
      return createFolderBoss();
    case 'node':
      return createNodeBoss();
    case 'cve':
      return createCveBoss();
    case 'factory':
      return createFactoryBoss(
        createEnemy(x - generatorOffset, y, 'generator'),
        createEnemy(x + generatorOffset, y, 'generator'),
      );
  }
}

export function createEnemy(
  x = floor.right - 24,
  y = floor.top + 24,
  kind: keyof typeof types = 'dependency',
) {
  return {
    x,
    y,
    stride: 0,
    kind,
    boss: createBoss(kind, x, y),
    get invulnerable(): boolean {
      return this.boss?.name === 'The Slop Factory' && this.boss.locked;
    },
    slop: kind === 'ai-slop' ? createSlop() : undefined,
    hallucination:
      kind === 'hallucination' ? { age: 0, nextCopy: 1.2 } : undefined,
    opened: false,
    infected: false,
    dual: undefined as DualLink | undefined,
    link: undefined as Link | undefined,
    health: types[kind].health,
    maxHealth: types[kind].health,
    healed: 0,
    radius: types[kind].radius,
    flash: 0,
  };
}

export type Enemy = ReturnType<typeof createEnemy>;

export function damageEnemy(
  enemies: Enemy[],
  index: number,
  attack: { damage: number; executeAt?: number; bypassShield?: boolean },
  kills: Enemy[],
) {
  const enemy = enemies[index];
  if (enemy.invulnerable) return;
  const shielded =
    enemy.boss?.name === 'CVE' && enemy.boss.shielded && !attack.bypassShield;
  const damage = shielded ? attack.damage / 4 : attack.damage;
  enemy.health =
    enemy.health <= (attack.executeAt ?? 0)
      ? 0
      : Math.max(0, enemy.health - damage);
  enemy.flash = 0.08;
  if (enemy.health === 0) {
    // Chains stay in head-to-tail order. The next segment now leads its own group.
    const next = enemies[index + 1];
    if (next?.link?.ahead === enemy) next.link = undefined;
    enemies.splice(index, 1);
    if (enemy.kind === 'illusion') return;
    if (enemy.kind === 'hallucination') {
      // Copies are appended after their source, preserving reverse attack iteration.
      for (let i = enemies.length - 1; i >= index; i--) {
        if (enemies[i].hallucination === enemy.hallucination)
          enemies.splice(i, 1);
      }
    }
    // A temporary defeat is worth nothing until both instances are down.
    if (enemy.dual) {
      const partner = enemy.dual.other;
      if (partner.health) {
        partner.dual!.remaining = revivalTime;
        return;
      }
      kills.push(partner);
    }
    kills.push(enemy);
  }
}

export function moveEnemy(
  enemy: Enemy,
  player: Player,
  seconds: number,
  routes?: Routes,
  speedFactor = 1,
) {
  enemy.healed = Math.max(0, enemy.healed - seconds);
  enemy.flash = Math.max(0, enemy.flash - seconds);
  if (!types[enemy.kind].speed || enemy.boss?.windingUp) return;
  if (enemy.boss?.name === 'Node.js 0.8') {
    // A few short steps, then a pause for breath.
    if (enemy.boss.age % 3.2 > 2.4 || enemy.boss.age % 0.48 > 0.32) return;
  }
  if (enemy.link) {
    followLink(enemy, enemy.link);
    return;
  }
  let speed = types[enemy.kind].speed;
  if (enemy.infected) speed *= 1.5;
  if (enemy.slop) {
    speed = growSlop(enemy, enemy.slop, seconds, routes?.walls);
    if (!speed) return;
  }
  if (routes && enemy.radius > routes.padding) {
    routes = widerRoutes(routes, enemy.radius, player);
  }
  const target = routes ? waypoint(routes, enemy, player) : player;
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const contact = playerRadius + enemy.radius;
  if (
    target === routes?.goal &&
    Math.hypot(enemy.x - player.x, enemy.y - player.y) <= contact
  )
    return;
  const stop =
    enemy.slop && (target === player || target === routes?.goal)
      ? firingDistance
      : target === player
        ? contact
        : 0;
  const distance = Math.hypot(dx, dy);
  if (distance <= stop) return;

  const travel = Math.min(speed * speedFactor * seconds, distance - stop);
  if (travel === distance) {
    enemy.x = target.x;
    enemy.y = target.y;
  } else {
    enemy.x += (dx / distance) * travel;
    enemy.y += (dy / distance) * travel;
  }
  if (enemy.boss) {
    const r = enemy.radius;
    enemy.x = Math.max(
      floor.left + r + 4,
      Math.min(floor.right - r - 4, enemy.x),
    );
    enemy.y = Math.max(floor.top + r + 3, Math.min(floor.bottom - r, enemy.y));
  }
  enemy.stride = (enemy.stride + travel) % 8;
}

export function findContact(enemies: Enemy[], player: Player) {
  for (const enemy of enemies) {
    // Allow for rounding when pursuit stops exactly at contact.
    if (
      Math.hypot(enemy.x - player.x, enemy.y - player.y) <=
      playerRadius + enemy.radius + contactTolerance
    )
      return enemy;
  }
  return undefined;
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y);
  if (enemy.healed > 0) {
    const top = y - enemy.radius - 10;
    ctx.fillStyle = colors.q;
    ctx.fillRect(x - 1, top, 3, 9);
    ctx.fillRect(x - 4, top + 3, 9, 3);
  }
  const sprites = types[enemy.kind].sprites;
  if (!sprites) {
    if (enemy.boss?.name === 'The Slop Factory')
      drawFactory(ctx, enemy, enemy.boss);
    if (enemy.boss?.name === 'CVE') drawCve(ctx, enemy, enemy.boss);
    if (enemy.boss?.name === 'node_modules') drawFolder(ctx, enemy, enemy.boss);
    if (enemy.boss?.name === 'Node.js 0.8') drawNode(ctx, enemy, enemy.boss);
    if (enemy.kind === 'polyfill') drawPolyfill(ctx, enemy);
    if (enemy.kind === 'hallucination' || enemy.kind === 'illusion')
      drawHallucination(ctx, enemy);
    if (enemy.slop) drawSlop(ctx, enemy, enemy.slop);
    return;
  }
  const { legs, shell } = sprites;
  let body = shell;
  if (enemy.kind === 'malicious') body = maliciousShell;
  if (enemy.infected) body = infectedShell;
  if (enemy.opened) body = bundle.opened;
  if (enemy.kind === 'chain' && !enemy.link) body = chain.leader;
  const left = x - shell[0].length / 2;
  const step = Math.floor(enemy.stride / 4);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(
    x - enemy.radius,
    y + legs[step].length - 1,
    enemy.radius * 2,
    3,
  );
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  drawSprite(ctx, legs[step], left, y + 1, tint);
  drawSprite(ctx, body, left, y - body.length + 4 - step, tint);
}
