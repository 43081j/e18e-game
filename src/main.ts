import { bindTouchControls } from './touch.ts';
import { campaignStage, wavesPerAct } from './campaign.ts';
import { drawDualLinks } from './sprites/dual-package.ts';
import { enemyIntros } from './enemy-intro.ts';
import { readSetup } from './dev-run.ts';
import { drawCorruption } from './sprites/cve.ts';
import { drawDust } from './sprites/node-js.ts';
import { drawShockwave } from './sprites/node-modules.ts';
import { updateBoss } from './bosses/boss.ts';
import { updatePolyfills } from './polyfill.ts';
import { drawPickup, updatePickup } from './pickup.ts';
import { drawContributor, updateContributor } from './contributor.ts';
import { fireSlop } from './ai-slop.ts';
import { drawEnemyShots, updateEnemyShots } from './enemy-shots.ts';
import { drawLinks } from './dependency-chain.ts';
import { drawCleanup } from './e18e.ts';
import { drawDroppedBomb, updateBomb } from './bomb.ts';
import { useItem, maxShield, type ItemEffect } from './items.ts';
import { revert } from './sprites/items.ts';
import {
  collectHearts,
  drawHearts,
  dropHearts,
  updateHearts,
} from './hearts.ts';
import { createLoadout, pnpmVersions } from './loadout.ts';
import { openShop } from './shop.ts';
import { drawSprite } from './sprites/draw.ts';
import { e18eLogo } from './sprites/e18e.ts';
import {
  createEnemy,
  drawEnemy,
  moveEnemy,
  findContact,
  type Enemy,
} from './enemy.ts';
import {
  createPlayer,
  dashCooldown,
  drawDashTrail,
  startDash,
  drawPlayer,
  maxHealth,
  movePlayer,
  updateHealth,
} from './player.ts';
import { clearWave, createRewards, recordKills } from './rewards.ts';
import { drawRoom, drawLights } from './room.ts';
import { selectTarget } from './targeting.ts';
import { updateRoutes } from './walls.ts';
import { createWave, nextWave, updateWave } from './waves.ts';
import {
  createWeapon,
  drawShots,
  updateWeapon,
  weaponProgress,
} from './weapon.ts';

const canvas = document.querySelector<HTMLCanvasElement>('.arena canvas');
const context = canvas?.getContext('2d');
if (!canvas || !context) throw new Error('Canvas 2D unavailable');

const room = new OffscreenCanvas(canvas.width, canvas.height);
const background = room.getContext('2d');
if (!background) throw new Error('Offscreen Canvas 2D unavailable');

const bossPanel = document.querySelector<HTMLElement>('#boss')!;
const bossName = bossPanel.querySelector('span')!;
const bossHealth = bossPanel.querySelector('[role=meter]')!;
const intro = document.querySelector<HTMLOutputElement>('#enemy-intro')!;
intro.addEventListener('animationend', () => {
  intro.hidden = true;
});
const contributor = document.querySelector<HTMLElement>('#contributor')!;
const contributorName = contributor.querySelector('strong')!;
contributor.addEventListener('animationend', () => {
  contributor.hidden = true;
});
const dashMeter = document.querySelector<HTMLElement>('#dash')!;
const health = document.querySelector<HTMLElement>('#health')!;
const gameOver = document.querySelector<HTMLDialogElement>('#game-over')!;
const setup = import.meta.env.DEV
  ? readSetup(new URLSearchParams(location.search))
  : undefined;

function createRun() {
  const player = createPlayer();
  const wave = createWave(setup?.wave);
  const loadout = createLoadout();
  if (setup) {
    player.health = setup.health;
    if (setup.gun !== loadout.slots[0]) {
      loadout.owned.push(setup.gun);
      loadout.slots.push(setup.gun);
      loadout.active = 1;
    }
  }
  return { player, wave, loadout };
}
let { player, wave, loadout } = createRun();
let rewards = createRewards();
const balance = document.querySelector('#balance')!;
const buildLog = document.querySelector<HTMLDialogElement>('#build-log')!;
const victory = document.querySelector<HTMLDialogElement>('#victory')!;
const rewardsDialog = document.querySelector<HTMLDialogElement>('#rewards')!;

function showRewards() {
  const summary = clearWave(rewards);
  showBalance();
  const stage = campaignStage(wave.number);
  rewardsDialog.querySelector('#act')!.textContent = stage.endless
    ? 'Endless'
    : `Act ${stage.act} · ${stage.name}`;
  rewardsDialog.querySelector('h1')!.textContent = `Wave ${wave.number} clear`;
  for (const [key, amount] of Object.entries(summary)) {
    const value = rewardsDialog.querySelector(`#${key}`)!;
    value.textContent = amount ? `${amount} KB` : '—';
  }
  rewardsDialog.querySelector('#funds')!.textContent = `${rewards.balance} KB`;
  rewardsDialog.querySelector<HTMLElement>('#dependabot')!.hidden =
    !stage.final;
  if (stage.final) buildLog.showModal();
  else showShop();
}

function showVictory() {
  const { kills, clean, elapsed, saved } = rewards.totals;
  const minutes = Math.floor(elapsed / 60);
  const seconds = String(Math.floor(elapsed % 60)).padStart(2, '0');
  victory.querySelector('#run-kills')!.textContent = String(kills);
  victory.querySelector('#run-contributors')!.textContent = String(
    rewards.contributors.size,
  );
  victory.querySelector('#run-clean')!.textContent = String(clean);
  victory.querySelector('#run-time')!.textContent = `${minutes}:${seconds}`;
  victory.querySelector('#run-saved')!.textContent = `${saved} KB`;
  victory.showModal();
}

function showShop() {
  openShop(loadout, rewards.balance, player);
  rewardsDialog.showModal();
}

function rewardKills(defeated: readonly Enemy[]) {
  recordKills(rewards, defeated.length);
  dropHearts(wave.hearts, defeated, player);
  showBalance();
}

function showBalance() {
  balance.textContent = `${rewards.balance} KB`;
}
showBalance();

const waveLabel = document.querySelector<HTMLOutputElement>('#wave')!;
const showWave = () => {
  intro.hidden = true;
  contributor.hidden = true;
  drawRoom(background, wave.routes.walls);
  const stage = campaignStage(wave.number);
  waveLabel.textContent = stage.endless
    ? `∞ ${wave.number}`
    : `Wave ${wave.number}`;
  waveLabel.title = stage.endless
    ? 'Endless'
    : `Act ${stage.act} · ${stage.name} · ${stage.position}/${wavesPerAct}`;
};
showWave();
let weapon = createWeapon();
const equipped = document.querySelector<HTMLOutputElement>('#equipped')!;
const slotKey = equipped.querySelector('kbd')!;
const gunName = equipped.querySelector('span')!;
const swapButton = document.querySelector<HTMLButtonElement>('#touch-swap')!;
const itemButton = document.querySelector<HTMLButtonElement>('#touch-item')!;
const meter = document.querySelector<HTMLElement>('#weapon-meter')!;

function showWeaponProgress() {
  const charge = Math.round(weaponProgress(weapon) * 100);
  const laser = weapon.gun.speed === 'instant';
  const level = laser ? Math.ceil(weapon.heat * 100) : charge;
  if (charge) {
    equipped.style.setProperty('--charge', `${charge}%`);
  } else if (equipped.style.length) {
    equipped.style.removeProperty('--charge');
  }
  if (!level) {
    if (!meter.hidden) meter.hidden = true;
    return;
  }
  if (meter.hidden) meter.hidden = false;
  meter.style.setProperty('--x', `${Math.round(player.x)}em`);
  meter.style.top = `${Math.round(player.y) - 16}em`;
  meter.setAttribute('aria-valuenow', String(level));
  meter.classList.toggle('overheated', laser && weapon.overheated);
}

function switchGun(slot: number) {
  if (!loadout.slots[slot]) return;
  if (weapon.charging && slot !== loadout.active) {
    weapon.charging = false;
    weapon.cooldown = 0;
  }
  loadout.active = slot;
  weapon.gun = loadout.slots[slot];
  showGun();
}

function showGun() {
  swapButton.disabled = !loadout.slots[1];
  const version =
    weapon.gun === pnpmVersions[0] ? ` v${weapon.pnpmVersion}` : '';
  slotKey.textContent = String(loadout.active + 1);
  gunName.textContent = weapon.gun.name + version;
  const gun = weapon.gun;
  if (gun.speed === 'instant') {
    meter.setAttribute('aria-label', 'Laser heat');
    meter.style.removeProperty('--charge-color');
  } else {
    const phase = gun.chargeTime ? 'charge' : 'cooldown';
    meter.setAttribute('aria-label', `${gun.name} ${phase}`);
    meter.style.setProperty('--charge-color', gun.color);
    gunName.style.setProperty('--charge-color', gun.color);
  }
}
switchGun(loadout.active);

health.setAttribute('aria-valuemax', String(maxHealth));
for (let i = 0; i < maxHealth; i++) {
  health.append(document.createElement('span'));
}

const shield = document.querySelector<HTMLElement>('#shield')!;
shield.ariaValueMax = String(maxShield);
for (let i = 0; i < maxShield; i++)
  shield.append(document.createElement('span'));

function showHealth() {
  health.parentElement!.title = `${player.health} HP · ${player.shield} shield`;
  shield.hidden = !player.shield;
  shield.ariaValueNow = String(player.shield);
  health.setAttribute('aria-valuenow', String(player.health));
}
showHealth();

const backpack = document.querySelector<HTMLOutputElement>('#backpack')!;
let startingHealth = player.health;
let itemEffect: ItemEffect | undefined;
let itemPressed = false;

function showBackpack() {
  itemButton.disabled = !loadout.item;
  backpack.hidden = !loadout.item;
  backpack.querySelector('span')!.textContent = loadout.item ?? '';
}

let firePressed = false;
const keys = new Set<string>();
const controls = new Set([
  'ShiftLeft',
  'ShiftRight',
  'KeyE',
  'KeyQ',
  'Digit1',
  'Digit2',
  'Space',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
]);
const menu = document.querySelector<HTMLDialogElement>('#menu')!;
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!;
let paused = false;
let frameId: number | undefined;
let previous: number | undefined;

function dash() {
  if (!wave.cleared && !wave.leader?.boss?.intro)
    startDash(player, touch.movement ?? keys);
}

const touch = bindTouchControls({
  dash,
  swap: () => switchGun(1 - loadout.active),
  item: () => {
    itemPressed = true;
  },
  fire: () => {
    firePressed = true;
  },
});

function clearInput() {
  touch.reset();
  keys.clear();
  itemPressed = false;
  firePressed = false;
}

function pause() {
  if (frameId === undefined) return;
  cancelAnimationFrame(frameId);
  frameId = undefined;
  clearInput();
  paused = true;
  menu.querySelector('h1')!.textContent = 'Paused';
  menu.querySelector('p')!.textContent =
    `Wave ${wave.number} · ${wave.leader?.boss?.name ?? campaignStage(wave.number).name}`;
  menu.querySelector('button')!.textContent = 'Resume';
  menu.showModal();
}

function resume() {
  paused = false;
  previous = undefined;
  frameId = requestAnimationFrame(frame);
  if (document.hidden) pause();
}

// Request fullscreen during the tap, while the browser still grants activation.
function enterFullscreen() {
  if (
    !document.fullscreenEnabled ||
    document.fullscreenElement ||
    !matchMedia('(pointer: coarse) and (display-mode: browser)').matches
  )
    return;
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .catch(() => {
      // The browser can decline fullscreen. Keep playing in the current viewport.
    });
}

menu.addEventListener('submit', enterFullscreen);
gameOver.addEventListener('submit', enterFullscreen);
menu.addEventListener('cancel', (event) => event.preventDefault());
menu.addEventListener('close', resume);
pauseButton.addEventListener('click', pause);
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (
    (paused || frameId !== undefined) &&
    (event.code === 'Escape' || event.code === 'KeyP')
  ) {
    event.preventDefault();
    if (event.repeat) return;
    if (paused) menu.close();
    else pause();
    return;
  }
  if (frameId === undefined) {
    // Holding fire through a clear must not activate the focused button.
    if (event.code === 'Space' && event.repeat) event.preventDefault();
    return;
  }
  if (!controls.has(event.code)) return;
  event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
    dash();
  } else if (event.code === 'KeyE') itemPressed = true;
  else if (event.code === 'KeyQ') switchGun(1 - loadout.active);
  else if (event.code === 'Digit1') switchGun(0);
  else if (event.code === 'Digit2') switchGun(1);
  else {
    keys.add(event.code);
    if (event.code === 'Space') firePressed = true;
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));

const rewardsDelay = 0.5;
let timeUntilRewards = rewardsDelay;
buildLog.addEventListener('cancel', (event) => event.preventDefault());
buildLog.addEventListener('close', showVictory);
victory.addEventListener('cancel', (event) => event.preventDefault());
victory.addEventListener('close', showShop);
rewardsDialog.addEventListener('cancel', (event) => event.preventDefault());
rewardsDialog.addEventListener('close', () => {
  startingHealth = player.health;
  showBackpack();
  showHealth();
  switchGun(loadout.active);
  nextWave(wave, player);
  player.dash.cooldown = 0;
  timeUntilRewards = rewardsDelay;
  showWave();
  weapon.shots.length = 0;
  weapon.cooldown = 0;
  weapon.charging = false;
  resume();
});

gameOver.addEventListener('close', () => {
  ({ player, wave, loadout } = createRun());
  rewards = createRewards();
  showBalance();
  showWave();
  weapon = createWeapon();
  timeUntilRewards = rewardsDelay;
  startingHealth = player.health;
  itemEffect = undefined;
  showBackpack();
  switchGun(loadout.active);
  showHealth();
  resume();
});

function showEnemyIntro(kind: Enemy['kind']) {
  const { name, hint, touchHint } = enemyIntros[kind]!;
  intro.querySelector('strong')!.textContent = name;
  intro.querySelector('span')!.textContent =
    touchHint && matchMedia('(pointer: coarse)').matches ? touchHint : hint;
  const icon = intro.querySelector('canvas')!.getContext('2d')!;
  icon.clearRect(0, 0, 26, 26);
  if (kind === 'esm') {
    drawEnemy(icon, createEnemy(8, 11, 'esm'));
    drawEnemy(icon, createEnemy(18, 19, 'commonjs'));
    intro.hidden = false;
    return;
  }
  const enemy = createEnemy(13, 16, kind);
  enemy.infected = kind === 'malicious';
  drawEnemy(icon, enemy);
  intro.hidden = false;
}

const drawFrame = (time: number) => {
  if (wave.introduction) {
    if (intro.hidden) showEnemyIntro(wave.introduction);
    wave.introduction = undefined;
  }
  const { hearts, enemies, leader } = wave;
  bossPanel.hidden = !leader;
  if (leader?.boss) {
    const boss = leader.boss;
    bossPanel.classList.toggle('intro', boss.intro > 0);
    if (bossName.textContent !== boss.name) bossName.textContent = boss.name;
    if (bossHealth.ariaValueMax !== String(boss.maxHealth))
      bossHealth.ariaValueMax = String(boss.maxHealth);
    const hp =
      boss.name === 'The Slop Factory'
        ? leader.health + boss.left.health + boss.right.health
        : leader.health;
    if (bossHealth.ariaValueNow !== String(hp))
      bossHealth.ariaValueNow = String(hp);
  }
  context.drawImage(room, 0, 0);
  drawLights(context, time);
  if (leader?.boss?.name === 'node_modules')
    drawShockwave(context, leader, leader.boss);
  if (leader?.boss?.name === 'Node.js 0.4')
    drawDust(context, leader, leader.boss);
  if (leader?.boss?.name === 'CVE') drawCorruption(context, leader.boss);
  drawHearts(context, hearts);
  drawDashTrail(context, player);
  drawLinks(context, enemies);
  drawDualLinks(context, enemies);
  for (const enemy of enemies) drawEnemy(context, enemy);
  drawShots(context, weapon);
  if (itemEffect?.kind === 'e18e') drawCleanup(context, player, itemEffect);
  if (itemEffect?.kind === 'Revert')
    drawSprite(
      context,
      revert,
      Math.round(player.x) - 8,
      Math.round(player.y) - 26,
    );
  drawEnemyShots(context, wave.shots);
  drawPlayer(context, player, weapon.gun);
  if (itemEffect?.kind === 'Bomb') drawDroppedBomb(context, itemEffect);
  drawPickup(context, wave.pickup);
  drawContributor(context, wave.contributor);
  const readiness = String(
    Math.floor(100 * (1 - player.dash.cooldown / dashCooldown)),
  );
  if (dashMeter.getAttribute('aria-valuenow') !== readiness)
    dashMeter.setAttribute('aria-valuenow', readiness);
  showWeaponProgress();
};

const frame: FrameRequestCallback = (time) => {
  frameId = undefined;
  const seconds = Math.min(time - (previous ?? time), 50) / 1000;
  previous = time;
  const { routes } = wave;
  const { walls } = routes;
  updateWave(wave, player, seconds);
  const leader = wave.leader;
  if (leader?.boss?.intro) {
    leader.boss.intro = Math.max(0, leader.boss.intro - seconds);
    itemPressed = false;
    firePressed = false;
    drawFrame(time);
    frameId = requestAnimationFrame(frame);
    return;
  }
  movePlayer(
    player,
    touch.movement ?? keys,
    seconds,
    walls,
    weapon.activeGun.mobility / 100,
  );
  updateRoutes(routes, player);
  // Keep animating after the last kill without affecting the time bonus.
  if (wave.cleared) timeUntilRewards -= seconds;
  else rewards.elapsed += seconds;
  const { enemies, hearts } = wave;
  const initialHealth = player.health;
  const initialShield = player.shield;
  if (!wave.cleared) updateHearts(hearts, player, seconds);
  const speed = wave.enemySpeed;
  for (const enemy of enemies) moveEnemy(enemy, player, seconds, routes, speed);
  if (itemEffect && itemEffect.kind !== 'Bomb') {
    itemEffect.remaining -= seconds;
    if (itemEffect.remaining <= 0) itemEffect = undefined;
  }
  let cleaned = false;
  if (itemPressed) {
    itemPressed = false;
    const effect = useItem(loadout, wave, player, startingHealth);
    if (effect) {
      itemEffect = effect;
      cleaned = effect.kind === 'e18e';
      if (effect.kind === 'e18e') rewardKills(effect.packages);
      showBackpack();
    }
  }
  const firing =
    !wave.cleared && (firePressed || touch.firing || keys.has('Space'));
  const target =
    firing || weapon.charging
      ? selectTarget(player, enemies, walls, weapon.gun.preferLowHealth)
      : undefined;
  const previousGun = weapon.activeGun;
  updateWeapon(weapon, player, firing, seconds, target, enemies, walls);
  if (previousGun !== weapon.activeGun) showGun();
  if (
    itemEffect?.kind === 'Bomb' &&
    updateBomb(itemEffect, wave, player, seconds, weapon.kills)
  )
    itemEffect = undefined;
  updateContributor(wave, player, seconds, weapon.kills);
  if (!leader) updatePolyfills(wave, seconds);
  const hazard = leader?.boss
    ? updateBoss(leader, leader.boss, wave, player, seconds, cleaned)
    : undefined;
  const previousContributor = wave.contributor;
  updatePickup(wave, player, seconds);
  if (wave.contributor && wave.contributor !== previousContributor) {
    contributorName.textContent = wave.contributor.name;
    contributor.hidden = false;
    rewards.contributors.add(wave.contributor.name);
  }
  if (weapon.kills.length) rewardKills(weapon.kills);
  firePressed = false;
  if (wave.cleared) wave.shots.length = 0;
  const hit = updateEnemyShots(wave.shots, player, seconds, walls);
  for (const enemy of enemies) {
    if (enemy.slop) fireSlop(enemy, enemy.slop, player, wave.shots, seconds);
  }
  const beforeDamage = player.health;
  updateHealth(player, hit ?? hazard ?? findContact(enemies, player), seconds);
  if (beforeDamage !== player.health) rewards.clean = false;
  if (timeUntilRewards <= 0 && !wave.contributor)
    collectHearts(hearts, player, wave.number);
  if (initialHealth !== player.health || initialShield !== player.shield)
    showHealth();

  drawFrame(time);
  if (player.health === 0) {
    clearInput();
    gameOver.showModal();
    return;
  }
  if (timeUntilRewards <= 0 && !wave.contributor) {
    clearInput();
    showRewards();
    return;
  }
  frameId = requestAnimationFrame(frame);
};

if (setup) resume();
else {
  drawFrame(0);
  const banner = menu.querySelector('canvas')!.getContext('2d')!;
  const hero = createPlayer();
  hero.x = 13;
  hero.y = 16;
  hero.facing = { x: 1, y: 0 };
  drawPlayer(banner, hero);
  drawSprite(banner, e18eLogo, 41, 2);
  drawEnemy(banner, createEnemy(98, 18));
  menu.showModal();
}

const portrait = matchMedia('(pointer: coarse) and (orientation: portrait)');
const rotate = document.querySelector<HTMLDialogElement>('#rotate')!;
rotate.addEventListener('cancel', (event) => event.preventDefault());
function checkOrientation() {
  if (portrait.matches) {
    pause();
    rotate.showModal();
  } else rotate.close();
}
portrait.addEventListener('change', checkOrientation);
checkOrientation();
