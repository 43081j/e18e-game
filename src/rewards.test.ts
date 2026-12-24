import { expect, test } from 'vitest';
import { clearWave, createRewards, recordKills } from './rewards.ts';

test('kill and clear rewards are guaranteed even on a slow, damaged wave', () => {
  const rewards = createRewards();
  rewards.elapsed = 8;
  rewards.clean = false;
  recordKills(rewards, 1);
  expect(rewards.balance).toBe(10);
  clearWave(rewards, 1);
  expect(rewards.balance).toBe(30);
});

test('clean and fast bonuses are independent and the deadline scales', () => {
  const rewards = createRewards();
  rewards.elapsed = 5;
  clearWave(rewards, 1);
  expect(rewards.balance).toBe(35);
  rewards.elapsed = 6;
  rewards.clean = false;
  clearWave(rewards, 2);
  expect(rewards.balance).toBe(65);
  clearWave(rewards, 3);
  expect(rewards.balance).toBe(110);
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
  expect(clearWave(rewards, 5)).toEqual({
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
