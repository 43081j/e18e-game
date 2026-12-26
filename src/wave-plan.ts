import {
  campaignStage,
  endlessTier,
  wavesPerAct,
  type BossKind,
} from './campaign.ts';

type Group =
  | 'dependency'
  | 'dual'
  | 'hallucination'
  | 'swarm'
  | 'chain'
  | 'bundle'
  | 'repair-pair'
  | 'ai-slop';
const groups: readonly Group[] = [
  'dependency',
  'dual',
  'hallucination',
  'swarm',
  'chain',
  'bundle',
  'repair-pair',
  'ai-slop',
];

export type Spawn = Group | BossKind | 'slop-pair' | 'grown-slop';

type Threat = Exclude<Spawn, BossKind>;
export const threatCost: Readonly<Record<Threat, number>> = {
  dependency: 1,
  dual: 4,
  hallucination: 4,
  swarm: 2,
  chain: 3,
  bundle: 4,
  'ai-slop': 3,
  'grown-slop': 5,
  'slop-pair': 6,
  'repair-pair': 6,
};

export function isBoss(kind: Spawn): kind is BossKind {
  return (
    kind === 'node_modules' ||
    kind === 'node' ||
    kind === 'cve' ||
    kind === 'factory'
  );
}

const firstDualWave = 11;
const firstHallucinationWave = 16;
const introductions: Partial<Record<number, readonly Threat[]>> = {
  1: ['dependency', 'dependency', 'dependency'],
  2: ['dependency', 'dependency', 'dependency', 'dependency'],
  3: ['swarm', 'dependency', 'dependency'],
  4: ['bundle', 'dependency', 'dependency'],
  6: ['chain', 'dependency', 'bundle', 'dependency'],
  7: ['slop-pair', 'swarm', 'dependency', 'dependency', 'dependency'],
  8: ['repair-pair', 'swarm', 'dependency', 'chain'],
  [firstHallucinationWave]: [
    'hallucination',
    'dependency',
    'swarm',
    'ai-slop',
    'bundle',
    'dual',
  ],
  [firstDualWave]: ['dual', 'swarm', 'bundle', 'ai-slop', 'dependency'],
};

const budgetBaseWave = 8;
const baseBudget = introductions[budgetBaseWave]!.reduce(
  (sum, kind) => sum + threatCost[kind],
  0,
);
const firstGrownWave = 9;
const grownChance = 0.2;

export function planWave(number: number): readonly Spawn[] {
  const { boss } = campaignStage(number);
  if (boss) return [boss];
  const intro = introductions[number];
  if (intro) return intro;

  // Add one point per regular wave after the wave eight baseline.
  const bossesSinceBase =
    Math.floor(number / wavesPerAct) - Math.floor(budgetBaseWave / wavesPerAct);
  let remaining = baseBudget + number - budgetBaseWave - bossesSinceBase;
  const plan: Threat[] = [];
  let previous: Group | undefined;
  let allowDual = number >= firstDualWave;
  let allowHallucination = number >= firstHallucinationWave;
  while (remaining > threatCost.dependency) {
    const choices = groups.filter(
      (kind) =>
        kind !== previous &&
        (kind !== 'dual' || allowDual) &&
        (kind !== 'hallucination' || allowHallucination) &&
        threatCost[kind] <= remaining,
    );
    const group = choices[Math.floor(Math.random() * choices.length)];
    const grown =
      group === 'ai-slop' &&
      number >= firstGrownWave &&
      remaining >= threatCost['grown-slop'] &&
      Math.random() < grownChance;
    const spawn = grown ? 'grown-slop' : group;
    plan.push(spawn);
    remaining -= threatCost[spawn];
    if (group === 'dual') allowDual = false;
    if (group === 'hallucination') allowHallucination = false;
    previous = group;
  }
  if (remaining) plan.push('dependency');
  return plan;
}

const spawnIntervals = [0.8, 0.7, 0.6, 0.5];

export function spawnInterval(number: number) {
  const tier = endlessTier(number);
  if (tier) return Math.max(35, 50 - 3 * (tier - 1)) / 100;
  return spawnIntervals[Math.floor((number - 1) / wavesPerAct)];
}

export function activeLimit(number: number) {
  const tier = endlessTier(number);
  if (tier) return Math.min(14, 9 + tier);
  return 5 + Math.floor(Math.max(0, number - 6) / 3);
}
