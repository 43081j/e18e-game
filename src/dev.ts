import { acts, wavesPerAct } from './campaign.ts';
import { maxTestWave } from './dev-run.ts';
import { createEnemy, drawEnemy } from './enemy.ts';
import { catalogue } from './loadout.ts';
import { maxHealth } from './player.ts';

const wave = document.querySelector<HTMLInputElement>('[name=wave]')!;
const weapon = document.querySelector<HTMLSelectElement>('[name=weapon]')!;
const health = document.querySelector<HTMLSelectElement>('[name=health]')!;
const bosses = document.querySelector('#bosses')!;

wave.max = String(maxTestWave);
for (const gun of catalogue) weapon.add(new Option(gun.name, gun.name));
for (let i = maxHealth; i > 0; i--)
  health.add(new Option('♥'.repeat(i), String(i)));

for (const [index, act] of acts.entries()) {
  const number = (index + 1) * wavesPerAct;
  const enemy = createEnemy(36, 36, act.boss);
  const button = document.createElement('button');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 72;
  drawEnemy(canvas.getContext('2d')!, enemy);
  const label = document.createElement('strong');
  label.textContent = enemy.boss!.name;
  button.append(canvas, 'Wave ' + number, label);
  if (act.plannedBoss) {
    const note = document.createElement('small');
    note.textContent = 'Planned · ' + act.plannedBoss;
    label.append(note);
  }
  button.type = 'submit';
  button.formNoValidate = true;
  button.addEventListener('click', () => {
    wave.value = String(number);
  });
  bosses.append(button);
}
