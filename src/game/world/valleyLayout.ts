import type { Interactable } from "@/types/game";
import { REGIONS } from "@/data/regions";

export const V_WORLD = { w: 2400, h: 1800 };
export const V_GATE = { x: 1200, y: 1715 };
export const V_SPAWN = { x: 1200, y: 1330 };

/** A river crosses the valley; the only way north is the bridge. */
export const RIVER = { y: 600, h: 80 };
export const V_BRIDGE = { x: 1200, w: 170 };

export const BEACON = { x: 1200, y: 960 };
export const FARMHOUSE = { x: 1640, y: 1440 };
export const V_JUNIPER = { x: 1400, y: 1230 };

export const V_STATIONS = {
  forecast: { x: 430, y: 1000, color: 0xffc857, label: "WEATHER STATION", flag: "forecast_done" },
  curve: { x: 1980, y: 960, color: 0xff9f43, label: "OLD OBSERVATORY", flag: "curve_done" },
  cluster: { x: 1200, y: 400, color: 0x5dffb0, label: "ORCHARD BARN", flag: "cluster_done" },
} as const;
export type ValleyStationId = keyof typeof V_STATIONS;

export const BARN = { x: 1580, y: 420 };

/** Crop fields: x, y (top-left), w, h, crop. Fields are drawn on the ground and are walkable. */
export const FIELDS: { x: number; y: number; w: number; h: number; crop: "wheat" | "greens" | "sunflower" | "pumpkin" }[] = [
  { x: 180, y: 1200, w: 480, h: 300, crop: "wheat" },
  { x: 600, y: 720, w: 440, h: 230, crop: "greens" },
  { x: 1400, y: 720, w: 400, h: 200, crop: "pumpkin" },
  { x: 1860, y: 1180, w: 400, h: 230, crop: "sunflower" },
];

export const WINDMILLS: [number, number][] = [[800, 1380], [2120, 1600], [260, 1640]];

/** Orchard trees north of the river: [x, y, fruit kind 0..2]. */
export const ORCHARD_TREES: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      out.push([200 + c * 135 + (r % 2) * 60, 200 + r * 120, 0 + (c < 2 ? 0 : c < 4 ? 1 : 2)]);
      if (c < 4) out.push([1820 + c * 130 + (r % 2) * 50, 200 + r * 120, (c + r) % 3]);
    }
  }
  return out;
})();

export const HAY: [number, number][] = [[720, 1560], [960, 1250], [1520, 1520], [1860, 1500], [240, 900], [2240, 860]];
export const FENCES: { x: number; y: number; w: number }[] = [
  { x: 180, y: 1180, w: 480 },
  { x: 1860, y: 1160, w: 400 },
];

const [S1, S2, S3] = REGIONS.valley.shards;
export const V_SHARDS = [
  { id: S1, x: 380, y: 1660 },
  { id: S2, x: 2280, y: 220 },
  { id: S3, x: 2300, y: 940 },
];

export const V_INTERACTABLES: Interactable[] = [
  { id: "juniper", label: "Juniper", verb: "Talk to", x: V_JUNIPER.x, y: V_JUNIPER.y, radius: 105 },
  { id: "forecast", label: "Weather Station", verb: "Use", x: V_STATIONS.forecast.x, y: V_STATIONS.forecast.y + 40, radius: 120 },
  { id: "curve", label: "Old Observatory", verb: "Use", x: V_STATIONS.curve.x, y: V_STATIONS.curve.y + 40, radius: 120 },
  { id: "cluster", label: "Orchard Barn", verb: "Use", x: V_STATIONS.cluster.x, y: V_STATIONS.cluster.y + 40, radius: 120 },
  { id: "beacon", label: "Forecast Beacon", verb: "Inspect", x: BEACON.x, y: BEACON.y + 40, radius: 120 },
  { id: "vgate", label: "World Gate", verb: "Use", x: V_GATE.x, y: V_GATE.y - 50, radius: 120 },
];
