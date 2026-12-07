/** Daily missions: three small goals per calendar day, picked from a pool by a seed made from the date. */

export type StatKey = "talks" | "challenges" | "stars3" | "travels" | "trainings" | "steps" | "shards";

export interface DailyTaskDef {
  id: string;
  label: string;
  stat: StatKey;
  target: number;
  xp: number;
  /** Only offered when this returns true (e.g. the lab must be open). */
  available?: (flags: Record<string, boolean>, ctx: { shardsLeft: number }) => boolean;
}

export const DAILY_POOL: DailyTaskDef[] = [
  { id: "talk3", label: "Chat with 3 characters", stat: "talks", target: 3, xp: 30 },
  { id: "steps400", label: "Take 400 steps exploring", stat: "steps", target: 400, xp: 30 },
  { id: "play1", label: "Finish any mini-game", stat: "challenges", target: 1, xp: 40 },
  { id: "play2", label: "Finish 2 mini-games", stat: "challenges", target: 2, xp: 60, available: (f) => !!f.quiz_done },
  { id: "perfect", label: "Earn 3 stars in any mini-game", stat: "stars3", target: 1, xp: 60 },
  { id: "travel2", label: "Travel through the World Gate twice", stat: "travels", target: 2, xp: 40, available: (f) => !!f.quiz_done },
  { id: "train2", label: "Train 2 models in the Neural Network Lab", stat: "trainings", target: 2, xp: 60, available: (f) => !!f.forest_restored },
  { id: "shard1", label: "Find a hidden data shard", stat: "shards", target: 1, xp: 50, available: (_f, c) => c.shardsLeft > 0 },
];

export const dailyById = (id: string) => DAILY_POOL.find((d) => d.id === id);

/** Local calendar date as YYYY-MM-DD. */
export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function yesterdayKey(today: string): string {
  const [y, m, d] = today.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d - 1));
}

/** Three distinct tasks for `date`, the same all day long. */
export function pickDailyTasks(date: string, flags: Record<string, boolean>, shardsLeft: number): string[] {
  const pool = DAILY_POOL.filter((t) => !t.available || t.available(flags, { shardsLeft }));
  let seed = date.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const picked: string[] = [];
  const usedStats = new Set<StatKey>();
  for (let guard = 0; picked.length < 3 && guard < 200; guard++) {
    const t = pool[Math.floor(rnd() * pool.length)];
    // One task per stat keeps the three goals varied.
    if (!picked.includes(t.id) && !usedStats.has(t.stat)) {
      picked.push(t.id);
      usedStats.add(t.stat);
    }
  }
  return picked;
}
