import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Appearance, MissionRecord, RegionId } from "@/types/game";
import { DEFAULT_APPEARANCE, unlockedCosmeticLabels } from "@/data/cosmetics";
import { levelFromXp, rankForLevel } from "@/data/progression";
import { achievementById } from "@/data/achievements";
import { CHALLENGES, ORIENTATION } from "@/data/missions";
import { REGIONS, REGION_ORDER, isRegionOpen, regionForShard } from "@/data/regions";
import { toast } from "./uiStore";
import { audio } from "@/lib/audio";

export const SHARD_XP = 25;
export const TOTAL_SHARDS = Object.values(REGIONS).reduce((n, r) => n + r.shards.length, 0);

type Pos = { x: number; y: number };

interface Progress {
  hasSave: boolean;
  appearance: Appearance;
  xp: number;
  flags: Record<string, boolean>;
  missions: Record<string, MissionRecord>;
  shards: string[];
  achievements: string[];
  /** Region the player is currently in. */
  region: RegionId;
  /** Last known position per region (null = use the region's spawn). */
  positions: Partial<Record<RegionId, Pos | null>>;
}

interface GameState extends Progress {
  newGame: (appearance: Appearance) => void;
  saveAppearance: (appearance: Appearance) => void;
  setFlags: (flags: string[]) => void;
  grantXp: (amount: number, reason?: string) => void;
  unlockAchievement: (id: string) => void;
  collectShard: (id: string) => void;
  completeMission: (id: string, stars: number, score: number) => { xp: number; firstClear: boolean; improved: boolean };
  setPosition: (region: RegionId, pos: Pos | null) => void;
  /** Moves the player to another region, arriving at `arrival` (or the region's spawn). */
  travel: (region: RegionId, arrival?: Pos | null) => void;
  resetProgress: () => void;
}

const fresh = (): Progress => ({
  hasSave: false,
  appearance: DEFAULT_APPEARANCE,
  xp: 0,
  flags: {},
  missions: {},
  shards: [],
  achievements: [],
  region: "hub",
  positions: {},
});

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => {
      /** Runs a mutation and announces level-ups, rank-ups and newly unlocked cosmetics. */
      const tracked = (mutate: () => void) => {
        const before = get();
        const lvlBefore = levelFromXp(before.xp);
        const cosBefore = unlockedCosmeticLabels({ level: lvlBefore, achievements: before.achievements });
        mutate();
        const after = get();
        const lvlAfter = levelFromXp(after.xp);
        if (lvlAfter > lvlBefore) {
          audio.play("levelup");
          toast({ kind: "level", title: `Level ${lvlAfter}!`, detail: "Your training is paying off." });
          const rb = rankForLevel(lvlBefore);
          const ra = rankForLevel(lvlAfter);
          if (ra !== rb) toast({ kind: "rank", title: `New rank: ${ra}`, detail: `Promoted from ${rb}` });
        }
        const cosAfter = unlockedCosmeticLabels({ level: lvlAfter, achievements: after.achievements });
        for (const c of cosAfter) if (!cosBefore.includes(c)) toast({ kind: "cosmetic", title: `Unlocked: ${c}`, detail: "Equip it in the dormitory wardrobe." });
      };

      return {
        ...fresh(),

        newGame: (appearance) => set({ ...fresh(), hasSave: true, appearance, missions: { [ORIENTATION.id]: { status: "available", stars: 0, bestScore: 0 } } }),

        saveAppearance: (appearance) => set({ appearance }),

        setFlags: (flags) => set((s) => ({ flags: { ...s.flags, ...Object.fromEntries(flags.map((f) => [f, true])) } })),

        grantXp: (amount, reason) => {
          if (amount <= 0) return;
          tracked(() => set((s) => ({ xp: s.xp + amount })));
          if (reason) toast({ kind: "xp", title: `+${amount} XP`, detail: reason });
        },

        unlockAchievement: (id) => {
          const def = achievementById(id);
          if (!def || get().achievements.includes(id)) return;
          tracked(() => set((s) => ({ achievements: [...s.achievements, id], xp: s.xp + def.xp })));
          audio.play("reward");
          toast({ kind: "achievement", title: def.title, detail: `${def.description} (+${def.xp} XP)` });
        },

        collectShard: (id) => {
          if (get().shards.includes(id)) return;
          tracked(() => set((s) => ({ shards: [...s.shards, id], xp: s.xp + SHARD_XP })));
          const region = regionForShard(id);
          const shards = get().shards;
          const n = region ? region.shards.filter((s) => shards.includes(s)).length : shards.length;
          const total = region ? region.shards.length : TOTAL_SHARDS;
          toast({ kind: "shard", title: `Data shard ${n}/${total}`, detail: `${region ? `${region.name} · ` : ""}+${SHARD_XP} XP` });
          if (region?.shardAchievement && n >= total) get().unlockAchievement(region.shardAchievement);
        },

        completeMission: (id, stars, score) => {
          const prev = get().missions[id];
          const prevStars = prev?.status === "completed" ? prev.stars : 0;
          const firstClear = prev?.status !== "completed";
          const def = CHALLENGES[id] ?? ORIENTATION;
          const xp = (firstClear ? def.baseXp : 0) + Math.max(0, stars - prevStars) * def.xpPerStar;
          tracked(() =>
            set((s) => ({
              xp: s.xp + xp,
              missions: {
                ...s.missions,
                [id]: {
                  status: "completed",
                  stars: Math.max(stars, prevStars),
                  bestScore: Math.max(score, prev?.bestScore ?? 0),
                  completedAt: prev?.completedAt ?? Date.now(),
                },
              },
            })),
          );
          return { xp, firstClear, improved: stars > prevStars };
        },

        setPosition: (region, pos) => set((s) => ({ positions: { ...s.positions, [region]: pos } })),

        travel: (region, arrival = null) => set((s) => ({ region, positions: { ...s.positions, [region]: arrival } })),

        resetProgress: () => set(fresh()),
      };
    },
    {
      name: "ai-academy-save",
      version: 2,
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<Progress> & { hubPosition?: Pos | null };
        if (version < 2) {
          // v1 only had the hub: carry its position over.
          p.region = "hub";
          p.positions = { hub: p.hubPosition ?? null };
          delete p.hubPosition;
        }
        return p as Progress;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        hasSave: s.hasSave, appearance: s.appearance, xp: s.xp, flags: s.flags, missions: s.missions,
        shards: s.shards, achievements: s.achievements, region: s.region, positions: s.positions,
      }),
    },
  ),
);
