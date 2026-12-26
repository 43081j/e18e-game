import { expect, test } from 'vitest';
import { acts, campaignStage, finalWave, wavesPerAct } from './campaign.ts';
import { createPlayer } from './player.ts';
import { createWave, nextWave, updateWave } from './waves.ts';

test('each of four acts ends with a dedicated boss and only wave 20 ends the campaign', () => {
  expect(finalWave).toBe(20);
  expect(wavesPerAct).toBe(5);
  const player = createPlayer();
  const wave = createWave();
  for (let i = 1; i <= finalWave; i++) {
    const stage = campaignStage(wave.number);
    expect(wave.number).toBe(i);
    expect(stage.act).toBe(Math.ceil(i / 5));
    expect(stage.position).toBe(((i - 1) % 5) + 1);
    expect(stage.endless).toBe(false);
    expect(stage.final).toBe(i === 20);
    if (i % 5 === 0) {
      expect(wave.plan).toEqual([acts[i / 5 - 1].boss]);
      expect(wave.routes.walls).toHaveLength(0);
      updateWave(wave, player, 0);
      expect(wave.leader?.boss).toBeDefined();
    } else {
      expect(stage.boss).toBeUndefined();
      expect(wave.routes.walls.length).toBeGreaterThan(0);
    }
    wave.pending = 0;
    wave.enemies.length = 0;
    nextWave(wave, player);
  }
  expect(wave.number).toBe(21);
  expect(campaignStage(wave.number)).toMatchObject({
    endless: true,
    final: false,
    position: 1,
  });
});

test('endless waves keep their numbers and repeat bosses every fifth wave', () => {
  for (let wave = 21; wave <= 45; wave++) {
    const stage = campaignStage(wave);
    expect(stage.act).toBeUndefined();
    expect(stage.endless).toBe(true);
    expect(stage.final).toBe(false);
    expect(stage.boss).toBe(campaignStage(wave - 20).boss);
    if (wave % 5 === 0) expect(createWave(wave).plan).toEqual([stage.boss]);
    else expect(stage.boss).toBeUndefined();
  }
});
