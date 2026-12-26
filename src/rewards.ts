// All rewards are in KB. Timers use seconds of active play.
const killReward = 10;
const clearReward = 20;
const cleanBonus = 15;
const fastBonus = 10;
const firstClearTime = 4;
const extraTimePerEnemy = 2;
const streakWindow = 2;
const multipliers = [1, 1.5, 2];

export function createRewards() {
  return {
    balance: 0,
    contributors: new Set<string>(),
    totals: { kills: 0, clean: 0, elapsed: 0, saved: 0 },
    elapsed: 0,
    clean: true,
    lastKill: -Infinity,
    streak: 0,
    streakBonus: 0,
    kills: 0,
  };
}

type Rewards = ReturnType<typeof createRewards>;

export function recordKills(rewards: Rewards, count: number) {
  rewards.kills += count;
  for (let i = 0; i < count; i++) {
    const chained = rewards.elapsed - rewards.lastKill <= streakWindow;
    rewards.streak = chained ? rewards.streak + 1 : 1;
    rewards.lastKill = rewards.elapsed;
    const tier = Math.min(rewards.streak, multipliers.length) - 1;
    const payout = killReward * multipliers[tier];
    rewards.balance += payout;
    rewards.streakBonus += payout - killReward;
  }
}

export function clearWave(rewards: Rewards) {
  const limit = firstClearTime + (rewards.kills - 1) * extraTimePerEnemy;
  const fast = rewards.elapsed <= limit;
  const clean = rewards.clean ? cleanBonus : 0;
  const speed = fast ? fastBonus : 0;
  const kills = rewards.kills * killReward;
  const streak = rewards.streakBonus;
  // Kills and streak bonuses were already credited during play.
  const payout = clearReward + clean + speed;
  rewards.balance += payout;
  const summary = {
    kills,
    streak,
    clear: clearReward,
    clean,
    fast: speed,
    total: kills + streak + payout,
  };

  rewards.totals.kills += rewards.kills;
  if (rewards.clean) rewards.totals.clean++;
  rewards.totals.elapsed += rewards.elapsed;
  rewards.totals.saved += summary.total;

  rewards.kills = 0;
  rewards.elapsed = 0;
  rewards.clean = true;
  rewards.lastKill = -Infinity;
  rewards.streak = 0;
  rewards.streakBonus = 0;
  return summary;
}
