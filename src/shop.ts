import {
  equip,
  purchase,
  rollOffers,
  slowdown,
  type Gun,
  type Loadout,
} from './loadout.ts';

const offers = document.querySelector('#offers')!;
const budget = document.querySelector('#budget')!;
const slots = document.querySelectorAll<HTMLSelectElement>('#loadout select');
const stats = document.querySelector('#stats')!;

function details(gun: Gun) {
  return `${gun.damage} dmg · ${gun.rate}/s · ${gun.speed} px/s · ${gun.size} MB · ${100 - slowdown(gun)}% move`;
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
  offers.replaceChildren();
  if (!loadout.offers.length) offers.textContent = 'All weapons acquired.';
  for (const gun of loadout.offers) {
    const row = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = gun.name;
    title.style.color = gun.color;
    const info = document.createElement('small');
    info.textContent = details(gun);
    const buy = document.createElement('button');

    buy.addEventListener('click', () => {
      if (purchase(loadout, gun, saved)) refresh();
    });
    row.append(title, info, buy);
    offers.append(row);
  }
  function refresh() {
    const available = saved - loadout.spent;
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
    stats.textContent = `${gun.name} · ${details(gun)}`;
  }
  refresh();
}
