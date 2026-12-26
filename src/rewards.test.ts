import { expect, test } from 'vitest';
import { clearWave, createRewards, recordKills } from './rewards.ts';

test('kill and clear rewards are guaranteed even on a slow, damaged wave', () => {
  const rewards = createRewards();
  rewards.elapsed = 8;
  rewards.clean = false;
  recordKills(rewards, 1);
  expect(rewards.balance).toBe(10);
  clearWave(rewards);
  expect(rewards.balance).toBe(30);
});

test('clean and fast bonuses are independent and the deadline scales', () => {
  const rewards = createRewards();
  recordKills(rewards, 3);
  rewards.elapsed = 8.1;
  expect(clearWave(rewards)).toMatchObject({ clean: 15, fast: 0 });
  recordKills(rewards, 4);
  rewards.elapsed = 10;
  rewards.clean = false;
  expect(clearWave(rewards)).toMatchObject({ clean: 0, fast: 10 });
  recordKills(rewards, 3);
  rewards.elapsed = 8;
  expect(clearWave(rewards)).toMatchObject({ clean: 15, fast: 10 });
});

test('streaks include simultaneous kills, cap at double and expire', () => {
  const rewards = createRewards();
  recordKills(rewards, 1);
  rewards.elapsed = 2;
  recordKills(rewards, 3);
  expect(rewards.balance).toBe(10 + 15 + 20 + 20);
  rewards.elapsed = 4.1;
  recordKills(rewards, 1);
  expect(rewards.balance).toBe(75);
  expect(clearWave(rewards)).toEqual({
    kills: 50,
    streak: 25,
    clear: 20,
    clean: 15,
    fast: 10,
    total: 120,
  });
  expect(rewards.balance).toBe(120);
  recordKills(rewards, 1);
  expect(rewards.balance).toBe(130);
  expect(rewards.streakBonus).toBe(0);
});

test('run totals include the last wave and preserve savings spent in the shop', () => {
  const rewards = createRewards();
  recordKills(rewards, 2);
  rewards.elapsed = 5;
  clearWave(rewards);
  rewards.balance -= 50;
  rewards.clean = false;
  rewards.elapsed = 60;
  recordKills(rewards, 1);
  clearWave(rewards);
  expect(rewards.totals).toEqual({
    kills: 3,
    clean: 1,
    elapsed: 65,
    saved: 100,
  });
  expect(rewards.balance).toBe(50);
});
