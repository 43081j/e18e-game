export type BossKind = 'node_modules' | 'node';

interface Act {
  name: string;
  boss: BossKind;
  plannedBoss?: string;
}

export const wavesPerAct = 5;
export const acts: readonly Act[] = [
  { name: 'Dependency bloat', boss: 'node_modules' },
  { name: 'Legacy baggage', boss: 'node' },
  // Keep the later acts playable with rematches until their bosses land.
  { name: 'Supply chain chaos', boss: 'node_modules', plannedBoss: 'CVE' },
  {
    name: 'AI-generated everything',
    boss: 'node',
    plannedBoss: 'The Slop Factory',
  },
];

export const finalWave = acts.length * wavesPerAct;

export function campaignStage(wave: number) {
  const index = Math.floor((wave - 1) / wavesPerAct);
  const position = ((wave - 1) % wavesPerAct) + 1;
  const act = acts[index];
  // Endless mode cycles through the campaign's bosses.
  const boss =
    position === wavesPerAct ? acts[index % acts.length].boss : undefined;
  return {
    act: act ? index + 1 : undefined,
    name: act?.name ?? 'Endless',
    position,
    boss,
    final: wave === finalWave,
    endless: wave > finalWave,
  };
}
