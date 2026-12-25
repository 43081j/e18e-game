type Group = 'dependency' | 'swarm' | 'chain' | 'bundle' | 'ai-slop';
const groups: readonly { kind: Group; cost: number }[] = [
  { kind: 'dependency', cost: 1 },
  { kind: 'swarm', cost: 2 },
  { kind: 'chain', cost: 3 },
  { kind: 'bundle', cost: 4 },
  { kind: 'ai-slop', cost: 4 },
];

export type Spawn =
  | Group
  | 'node_modules'
  | 'node'
  | 'slop-pair'
  | 'grown-slop';

export function isBoss(kind: Spawn): kind is 'node_modules' | 'node' {
  return kind === 'node_modules' || kind === 'node';
}

const introductions: readonly Spawn[][] = [
  ['dependency', 'dependency', 'dependency'],
  ['dependency', 'dependency', 'dependency', 'dependency'],
  ['swarm', 'dependency', 'dependency'],
  ['bundle', 'dependency', 'dependency'],
  ['node_modules'],
  ['chain', 'dependency', 'dependency', 'dependency'],
  ['slop-pair', 'swarm', 'dependency', 'dependency', 'dependency'],
];

const firstBudget = 11;
const firstGrownWave = 9;
const grownChance = 0.2;

export function planWave(number: number): readonly Spawn[] {
  if (number === 10) return ['node'];
  const intro = introductions[number - 1];
  if (intro) return intro;

  let remaining = firstBudget + number - introductions.length - 1;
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
