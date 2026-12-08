import type { Interactable } from "@/types/game";
import { REGIONS } from "@/data/regions";

export const C_WORLD = { w: 2400, h: 1800 };
/** The distant skyline occupies the top of the map. */
export const C_SKY = 200;
export const C_GATE = { x: 1200, y: 1715 };
export const C_SPAWN = { x: 1200, y: 1330 };

export const C_PLAZA = { x: 1200, y: 860, r: 290 };
export const SORTER = { x: 1200, y: 830 };
export const C_SORA = { x: 1030, y: 1000 };

/** Vertical avenue (gate -> plaza -> Message Tower) and the cross avenue cars hover along. */
export const AVENUE_V = { x: 1200, w: 150 };
export const AVENUE_H = { y: 1210, h: 110 };

export const C_STATIONS = {
  tree: { x: 520, y: 870, color: 0xff6fb5, label: "SORTING OFFICE", flag: "tree_done" },
  knn: { x: 1880, y: 870, color: 0x5ef2ff, label: "CENSUS KIOSK", flag: "knn_done" },
  filter: { x: 1200, y: 430, color: 0xffc857, label: "MESSAGE TOWER", flag: "filter_done" },
} as const;
export type CityStationId = keyof typeof C_STATIONS;

export interface CityBuilding {
  x: number;
  y: number;
  w: number;
  front: number;
  roof: number;
  palette: "pink" | "cyan" | "violet";
  sign?: string;
}

export const C_BUILDINGS: CityBuilding[] = [
  { x: 330, y: 560, w: 380, front: 190, roof: 90, palette: "pink", sign: "NEON NOODLES" },
  { x: 800, y: 540, w: 240, front: 250, roof: 80, palette: "cyan" },
  { x: 1600, y: 540, w: 240, front: 250, roof: 80, palette: "violet" },
  { x: 2070, y: 560, w: 380, front: 190, roof: 90, palette: "cyan", sign: "DATA DINER" },
  { x: 300, y: 1580, w: 340, front: 170, roof: 90, palette: "violet", sign: "PIXEL ARCADE" },
  { x: 770, y: 1610, w: 260, front: 150, roof: 80, palette: "pink" },
  { x: 1650, y: 1610, w: 260, front: 150, roof: 80, palette: "cyan" },
  { x: 2100, y: 1580, w: 340, front: 170, roof: 90, palette: "pink", sign: "LABEL & CO." },
];

export const C_FOUNTAIN = { x: 1440, y: 1440 };

const [S1, S2, S3] = REGIONS.city.shards;
export const C_SHARDS = [
  { id: S1, x: 2320, y: 330 },
  { id: S2, x: 550, y: 1470 },
  { id: S3, x: 1440, y: 1530 },
];

export const C_LAMPS: [number, number][] = [
  [1100, 330], [1300, 330], [1100, 520], [1300, 520],
  [180, 1140], [480, 1140], [780, 1140], [1620, 1140], [1920, 1140], [2220, 1140],
  [180, 1290], [480, 1290], [780, 1290], [1620, 1290], [1920, 1290], [2220, 1290],
  [1100, 1360], [1300, 1360], [1100, 1520], [1300, 1520],
];

export const C_PLANTERS: [number, number][] = [
  [960, 640], [1440, 640], [920, 1060], [1480, 1060], [260, 860], [2140, 860], [1000, 400], [1400, 400],
];

export const C_INTERACTABLES: Interactable[] = [
  { id: "sora", label: "Sora", verb: "Talk to", x: C_SORA.x, y: C_SORA.y, radius: 105 },
  { id: "tree", label: "Sorting Office", verb: "Use", x: C_STATIONS.tree.x, y: C_STATIONS.tree.y + 40, radius: 120 },
  { id: "knn", label: "Census Kiosk", verb: "Use", x: C_STATIONS.knn.x, y: C_STATIONS.knn.y + 40, radius: 120 },
  { id: "filter", label: "Message Tower", verb: "Use", x: C_STATIONS.filter.x, y: C_STATIONS.filter.y + 40, radius: 120 },
  { id: "sorter", label: "City Sorter", verb: "Inspect", x: SORTER.x, y: SORTER.y + 40, radius: 120 },
  { id: "fountain", label: "Fountain", verb: "Inspect", x: C_FOUNTAIN.x, y: C_FOUNTAIN.y + 20, radius: 90 },
  { id: "cgate", label: "World Gate", verb: "Use", x: C_GATE.x, y: C_GATE.y - 50, radius: 120 },
];
