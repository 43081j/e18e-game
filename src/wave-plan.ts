import { campaignStage, type BossKind } from './campaign.ts';

type Group = 'dependency' | 'swarm' | 'chain' | 'bundle' | 'ai-slop';
const groups: readonly { kind: Group; cost: number }[] = [
  { kind: 'dependency', cost: 1 },
  { kind: 'swarm', cost: 2 },
  { kind: 'chain', cost: 3 },
  { kind: 'bundle', cost: 4 },
  { kind: 'ai-slop', cost: 4 },
];

export type Spawn = Group | BossKind | 'slop-pair' | 'grown-slop';

export function isBoss(kind: Spawn): kind is BossKind {
  return kind === 'node_modules' || kind === 'node';
}

const introductions: Partial<Record<number, readonly Spawn[]>> = {
  1: ['dependency', 'dependency', 'dependency'],
  2: ['dependency', 'dependency', 'dependency', 'dependency'],
  3: ['swarm', 'dependency', 'dependency'],
  4: ['bundle', 'dependency', 'dependency'],
  6: ['chain', 'dependency', 'dependency', 'dependency'],
  7: ['slop-pair', 'swarm', 'dependency', 'dependency', 'dependency'],
};

const firstRandomWave = 8;
const firstBudget = 11;
const firstGrownWave = 9;
const grownChance = 0.2;

export function planWave(number: number): readonly Spawn[] {
  const { boss } = campaignStage(number);
  if (boss) return [boss];
  const intro = introductions[number];
  if (intro) return intro;

  let remaining = firstBudget + number - firstRandomWave;
  const plan: Spawn[] = [];
  while (remaining > 0) {
    const choices = groups.filter((group) => group.cost <= remaining);
    const group = choices[Math.floor(Math.random() * choices.length)];
    const grown =
      group.kind === 'ai-slop' &&
      number >= firstGrownWave &&
      Math.random() < grownChance;
    plan.push(grown ? 'grown-slop' : group.kind);
    remaining -= group.cost;
  }
  return plan;
}

export function activeLimit(number: number) {
  return Math.min(10, 5 + Math.floor(Math.max(0, number - 6) / 3));
}
