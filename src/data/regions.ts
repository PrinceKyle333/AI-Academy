import type { RegionId } from "@/types/game";
import type { MusicTheme } from "@/lib/audio";

export interface RegionDef {
  id: RegionId;
  name: string;
  tagline: string;
  /** The AI concept this region teaches. */
  concept: string;
  /** Phaser scene key, or null while the region is not built yet. */
  scene: string | null;
  /** Flag required to travel here. */
  unlockFlag?: string;
  /** Shown on the map while locked. */
  lockedHint: string;
  color: string;
  music: MusicTheme;
  /** Position on the world map, in % of the map's width/height. */
  map: { x: number; y: number };
  /** Hidden data shards in this region. */
  shards: string[];
  /** Achievement for finding every shard in this region. */
  shardAchievement?: string;
}

export const REGIONS: Record<RegionId, RegionDef> = {
  hub: {
    id: "hub",
    name: "Nexus Academy",
    tagline: "Where every trainer begins.",
    concept: "What is AI?",
    scene: "Hub",
    lockedHint: "",
    color: "#5ef2ff",
    music: "academy",
    map: { x: 50, y: 56 },
    shards: ["shard-garden", "shard-roof", "shard-grove"],
    shardAchievement: "shard_seeker",
  },
  forest: {
    id: "forest",
    name: "Data Forest",
    tagline: "Where all learning begins: with data.",
    concept: "Data collection & labeling",
    scene: "Forest",
    unlockFlag: "quiz_done",
    lockedHint: "Complete Academy Orientation",
    color: "#5dffb0",
    music: "forest",
    map: { x: 22, y: 34 },
    shards: ["shard-stump", "shard-falls", "shard-hollow"],
    shardAchievement: "forest_seeker",
  },
  city: {
    id: "city",
    name: "Classification City",
    tagline: "Everything in its right place.",
    concept: "Classification",
    scene: "City",
    unlockFlag: "lab_restored",
    lockedHint: "Restore the Neural Network Lab",
    color: "#ff6fb5",
    music: "city",
    map: { x: 78, y: 30 },
    shards: ["shard-tower", "shard-alley", "shard-fountain"],
    shardAchievement: "city_seeker",
  },
  lab: {
    id: "lab",
    name: "Neural Network Lab",
    tagline: "Thousands of tiny neurons, one big idea.",
    concept: "Neural networks",
    scene: "Lab",
    unlockFlag: "forest_restored",
    lockedHint: "Restore the Data Forest",
    color: "#a78bfa",
    music: "lab",
    map: { x: 80, y: 76 },
    shards: ["shard-server", "shard-vent", "shard-archive"],
    shardAchievement: "lab_seeker",
  },
  valley: {
    id: "valley",
    name: "Prediction Valley",
    tagline: "Learning from the past to guess the future.",
    concept: "Prediction & patterns",
    scene: "Valley",
    unlockFlag: "city_restored",
    lockedHint: "Restore Classification City",
    color: "#ffc857",
    music: "valley",
    map: { x: 24, y: 78 },
    shards: ["shard-mill", "shard-orchard", "shard-ridge"],
    shardAchievement: "valley_seeker",
  },
};

export const REGION_ORDER: RegionId[] = ["hub", "forest", "city", "lab", "valley"];

/** Map roads between regions (drawn on the world map). */
export const ROUTES: [RegionId, RegionId][] = [
  ["hub", "forest"],
  ["hub", "city"],
  ["hub", "lab"],
  ["hub", "valley"],
  ["forest", "city"],
  ["lab", "valley"],
];

export const isRegionOpen = (id: RegionId, flags: Record<string, boolean>) => {
  const r = REGIONS[id];
  return !!r.scene && (!r.unlockFlag || !!flags[r.unlockFlag]);
};

export const regionForShard = (shardId: string) => REGION_ORDER.map((id) => REGIONS[id]).find((r) => r.shards.includes(shardId));

export const ALL_SHARDS = REGION_ORDER.flatMap((id) => REGIONS[id].shards);
