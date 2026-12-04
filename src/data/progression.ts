/** Total XP required to reach each level (index 0 = level 1). */
export const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700, 3250, 3850, 4500];
export const MAX_LEVEL = LEVEL_XP.length;

export const RANKS = [
  { minLevel: 1, name: "Beginner" },
  { minLevel: 3, name: "Data Explorer" },
  { minLevel: 5, name: "Junior Trainer" },
  { minLevel: 7, name: "AI Engineer" },
  { minLevel: 9, name: "Neural Architect" },
  { minLevel: 11, name: "Deep Learning Specialist" },
  { minLevel: 13, name: "Master AI Architect" },
] as const;

export function levelFromXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  return level;
}

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const floor = LEVEL_XP[level - 1];
  const ceil = LEVEL_XP[level] ?? floor;
  const needed = ceil - floor;
  const into = xp - floor;
  return { level, into, needed, pct: needed > 0 ? Math.min(1, into / needed) : 1, maxed: level >= MAX_LEVEL };
}

export function rankForLevel(level: number): string {
  let name: string = RANKS[0].name;
  for (const r of RANKS) if (level >= r.minLevel) name = r.name;
  return name;
}
