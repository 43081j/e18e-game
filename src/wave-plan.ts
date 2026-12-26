import { campaignStage, wavesPerAct, type BossKind } from './campaign.ts';

type Group =
  | 'dependency'
  | 'swarm'
  | 'chain'
  | 'bundle'
  | 'repair-pair'
  | 'ai-slop';
const groups: readonly Group[] = [
  'dependency',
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

const introductions: Partial<Record<number, readonly Threat[]>> = {
  1: ['dependency', 'dependency', 'dependency'],
  2: ['dependency', 'dependency', 'dependency', 'dependency'],
  3: ['swarm', 'dependency', 'dependency'],
  4: ['bundle', 'dependency', 'dependency'],
  6: ['chain', 'dependency', 'bundle', 'dependency'],
  7: ['slop-pair', 'swarm', 'dependency', 'dependency', 'dependency'],
  8: ['repair-pair', 'swarm', 'dependency', 'chain'],
};

const lastIntroWave = 8;
const introBudget = introductions[lastIntroWave]!.reduce(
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

  // Add one point per regular wave after the final scripted encounter.
  const bossesSinceIntro =
    Math.floor(number / wavesPerAct) - Math.floor(lastIntroWave / wavesPerAct);
  let remaining = introBudget + number - lastIntroWave - bossesSinceIntro;
  const plan: Threat[] = [];
  let previous: Group | undefined;
  while (remaining > threatCost.dependency) {
    const choices = groups.filter(
      (kind) => kind !== previous && threatCost[kind] <= remaining,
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
    previous = group;
  }
  if (remaining) plan.push('dependency');
  return plan;
}

export function activeLimit(number: number) {
  return Math.min(10, 5 + Math.floor(Math.max(0, number - 6) / 3));
}
