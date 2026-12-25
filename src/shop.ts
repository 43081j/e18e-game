import { drawSprite } from './sprites/draw.ts';
import { e18eLogo } from './sprites/e18e.ts';
import { buyE18e, e18ePrice } from './e18e.ts';
import {
  catalogue,
  equip,
  purchase,
  rollOffers,
  type Gun,
  type Loadout,
} from './loadout.ts';

const special = document.querySelector<HTMLButtonElement>('#special button')!;
const offers = document.querySelector('#offers')!;
const budget = document.querySelector('#budget')!;
const slots = document.querySelectorAll<HTMLSelectElement>('#loadout select');
const stats = document.querySelector('#stats')!;

const maxMobility = Math.max(...catalogue.map((gun) => gun.mobility));
const maxDamage = Math.max(...catalogue.map((gun) => gun.damage));
const maxRate = Math.max(...catalogue.map((gun) => gun.rate));
const maxSpeed = Math.max(
  ...catalogue.map((gun) => gun.speed).filter((speed) => speed !== 'instant'),
);

function stat(
  name: string,
  value: number,
  max: number,
  unit: string,
  text = `${value}${unit}`,
) {
  const meter = document.createElement('meter');
  meter.max = max;
  meter.value = value;
  meter.setAttribute('aria-label', name);
  meter.title = `${name}: ${text}`;
  meter.setAttribute('aria-valuetext', text);
  return meter;
}

function icon(rows: string[], accent?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  canvas.setAttribute('aria-hidden', 'true');
  drawSprite(canvas.getContext('2d')!, rows, 0, 0, undefined, accent);
  return canvas;
}

special.parentElement!.prepend(icon(e18eLogo));

function details(gun: Gun) {
  const info = document.createElement('div');
  info.className = 'gun-details';
  const title = document.createElement('strong');
  title.textContent = gun.name;
  title.style.color = gun.color;
  const bars = document.createElement('div');
  bars.className = 'bars';
  bars.append(
    stat(
      'Damage',
      gun.damage,
      maxDamage,
      gun.speed !== 'instant' && gun.scatter ? ' per pellet' : ' per hit',
    ),
    stat(
      'Fire rate',
      gun.rate,
      maxRate,
      gun.speed === 'instant' ? ' hits/s' : ' shots/s',
    ),
    gun.speed === 'instant'
      ? stat('Velocity', maxSpeed, maxSpeed, '', 'Instant')
      : stat('Velocity', gun.speed, maxSpeed, ' px/s'),
    stat('Mobility', gun.mobility, maxMobility, '% movement speed'),
  );
  info.append(title);
  if (gun.effect) {
    const effect = document.createElement('small');
    effect.textContent = gun.effect;
    info.append(effect);
  }
  if (gun.description) info.title = gun.description;
  return [icon(gun.sprites.right.rows, gun.color), info, bars];
}

export function openShop(loadout: Loadout, saved: number) {
  rollOffers(loadout);
  const events = new AbortController();
  document
    .querySelector('#rewards')!
    .addEventListener('close', () => events.abort(), { once: true });
  for (const [i, select] of slots.entries()) {
    select.addEventListener(
      'change',
      () => {
        equip(loadout, i, loadout.owned[select.selectedIndex]);
        refresh();
      },
      { signal: events.signal },
    );
  }
  special.addEventListener(
    'click',
    () => {
      if (buyE18e(loadout, saved)) refresh();
    },
    { signal: events.signal },
  );
  offers.replaceChildren();
  for (const gun of loadout.offers) {
    const row = document.createElement('div');
    const buy = document.createElement('button');

    buy.addEventListener('click', () => {
      if (purchase(loadout, gun, saved)) refresh();
    });
    row.append(...details(gun), buy);
    offers.append(row);
  }
  function refresh() {
    const available = saved - loadout.spent;
    special.disabled = loadout.e18e || available < e18ePrice;
    special.textContent = loadout.e18e ? 'Ready' : `${e18ePrice} KB`;
    special.setAttribute(
      'aria-label',
      loadout.e18e ? 'e18e ready' : `Buy e18e for ${e18ePrice} KB`,
    );
    budget.textContent = `${available} KB`;
    const buttons = offers.querySelectorAll('button');
    for (const [i, gun] of loadout.offers.entries()) {
      const owned = loadout.owned.includes(gun);
      buttons[i].setAttribute(
        'aria-label',
        owned ? `${gun.name} owned` : `Buy ${gun.name} for ${gun.price} KB`,
      );
      buttons[i].disabled = owned || available < gun.price;
      buttons[i].textContent = owned ? 'Owned' : `${gun.price} KB`;
    }
    for (const [i, select] of slots.entries()) {
      select.toggleAttribute('data-active', i === loadout.active);
      select.disabled = !loadout.slots[i];
      select.replaceChildren();
      if (select.disabled) select.add(new Option('Empty'));
      else
        for (const gun of loadout.owned) {
          select.add(
            new Option(gun.name, gun.name, false, gun === loadout.slots[i]),
          );
        }
    }
    const gun = loadout.slots[loadout.active];
    stats.replaceChildren(...details(gun));
  }
  refresh();
}
