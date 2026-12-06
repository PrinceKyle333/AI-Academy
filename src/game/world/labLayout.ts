import type { Interactable } from "@/types/game";
import { REGIONS } from "@/data/regions";

export const L_WORLD = { w: 2000, h: 1500 };
export const L_GATE = { x: 1000, y: 1440 };
export const L_SPAWN = { x: 1000, y: 1060 };

/** The back wall (with screens) occupies the top of the map. */
export const BACK_WALL = 210;

export const CORE = { x: 1000, y: 660 };
export const L_CIRCUIT = { x: 1180, y: 920 };

export const STATIONS = {
  vision: { x: 420, y: 780, color: 0xff6fb5, label: "VISION BENCH", flag: "vision_done" },
  regress: { x: 1580, y: 780, color: 0xffc857, label: "PREDICTION CONSOLE", flag: "regress_done" },
  forge: { x: 1000, y: 380, color: 0xa78bfa, label: "NETWORK FORGE", flag: "forge_done" },
} as const;
export type StationId = keyof typeof STATIONS;

const [S1, S2, S3] = REGIONS.lab.shards;
export const L_SHARDS = [
  { id: S1, x: 110, y: 1380 },
  { id: S2, x: 1890, y: 300 },
  { id: S3, x: 150, y: 300 },
];

/** Server racks: [x, y]. They block movement. */
export const RACKS: [number, number][] = [
  [140, 560], [140, 700], [140, 840], [1860, 560], [1860, 700], [1860, 840],
  [520, 300], [640, 300], [1360, 300], [1480, 300],
  [300, 1180], [420, 1180], [1580, 1180], [1700, 1180],
];

export const PLANTS: [number, number][] = [
  [300, 420], [1700, 420], [700, 1020], [1300, 1020], [240, 1400], [1760, 1400], [820, 1280], [1180, 1280],
];

export const L_INTERACTABLES: Interactable[] = [
  { id: "circuit", label: "Circuit", verb: "Talk to", x: L_CIRCUIT.x, y: L_CIRCUIT.y, radius: 105 },
  { id: "vision", label: "Vision Bench", verb: "Use", x: STATIONS.vision.x, y: STATIONS.vision.y + 40, radius: 120 },
  { id: "regress", label: "Prediction Console", verb: "Use", x: STATIONS.regress.x, y: STATIONS.regress.y + 40, radius: 120 },
  { id: "forge", label: "Network Forge", verb: "Use", x: STATIONS.forge.x, y: STATIONS.forge.y + 40, radius: 120 },
  { id: "core", label: "Neural Core", verb: "Inspect", x: CORE.x, y: CORE.y + 40, radius: 120 },
  { id: "lgate", label: "World Gate", verb: "Use", x: L_GATE.x, y: L_GATE.y - 50, radius: 120 },
];
