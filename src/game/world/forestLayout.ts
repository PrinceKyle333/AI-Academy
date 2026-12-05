import type { Interactable } from "@/types/game";
import { TRAP_IDS } from "@/data/missions";
import { REGIONS } from "@/data/regions";

export const F_WORLD = { w: 2400, h: 1800 };

/** World Gate at the south edge; players arrive just north of it. */
export const F_GATE = { x: 1200, y: 1730 };
export const F_SPAWN = { x: 1200, y: 1330 };

/** A stream crosses the forest; the bridge is the only way over. */
export const STREAM = { y: 820, h: 76 };
export const BRIDGE = { x: 1200, w: 150 };

export const CAMP = { x: 700, y: 1250 };
export const ECHO = { x: 860, y: 1300 };
export const TABLE = { x: 560, y: 1350 };
export const DATA_TREE = { x: 1200, y: 580 };
export const F_PIXEL = { x: 1760, y: 1250 };

export const TRAPS: { id: (typeof TRAP_IDS)[number]; x: number; y: number }[] = [
  { id: "trap-1", x: 380, y: 1560 },
  { id: "trap-2", x: 1900, y: 1580 },
  { id: "trap-3", x: 2120, y: 1080 },
  { id: "trap-4", x: 430, y: 600 },
  { id: "trap-5", x: 1880, y: 420 },
  { id: "trap-6", x: 760, y: 300 },
];

const [S1, S2, S3] = REGIONS.forest.shards;
export const F_SHARDS = [
  { id: S1, x: 120, y: 1100 },
  { id: S2, x: 2290, y: 700 },
  { id: S3, x: 1540, y: 190 },
];

/** Dirt paths: x, y (top), w, h. */
export const F_PATHS = [
  { x: 1200, y: 900, w: 110, h: 760 }, // gate -> bridge
  { x: 1200, y: 650, w: 110, h: 170 }, // bridge -> tree
  { x: 930, y: 1270, w: 540, h: 90 }, // trunk -> camp
  { x: 1480, y: 1230, w: 560, h: 90 }, // trunk -> pixel
];

export const F_INTERACTABLES: Interactable[] = [
  { id: "echo", label: "Echo", verb: "Talk to", x: ECHO.x, y: ECHO.y, radius: 105 },
  { id: "pixel", label: "Pixel", verb: "Talk to", x: F_PIXEL.x, y: F_PIXEL.y, radius: 105 },
  { id: "station", label: "Labeling Table", verb: "Use", x: TABLE.x, y: TABLE.y + 30, radius: 115 },
  { id: "tree", label: "Great Data Tree", verb: "Use", x: DATA_TREE.x, y: DATA_TREE.y + 130, radius: 130 },
  { id: "fgate", label: "World Gate", verb: "Use", x: F_GATE.x, y: F_GATE.y - 50, radius: 120 },
  { id: "tent", label: "Echo's Tent", verb: "Inspect", x: CAMP.x, y: CAMP.y + 20, radius: 90 },
  ...TRAPS.map((t, i) => ({ id: t.id, label: `Camera Trap ${i + 1}`, verb: "Check", x: t.x, y: t.y + 10, radius: 90 })),
];

/* ---------------- Procedural tree scatter (deterministic) ---------------- */

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

type Box = [x: number, y: number, w: number, h: number];

/** Areas trees must stay out of: paths, the stream, clearings around everything you can visit. */
const KEEP_CLEAR: Box[] = [
  ...F_PATHS.map((p) => [p.x - p.w / 2 - 40, p.y - 40, p.w + 80, p.h + 80] as Box),
  [0, STREAM.y - 50, F_WORLD.w, STREAM.h + 100],
  [CAMP.x - 300, CAMP.y - 190, 560, 330], // camp clearing
  [DATA_TREE.x - 330, DATA_TREE.y - 420, 660, 640], // tree clearing
  [F_GATE.x - 220, F_GATE.y - 300, 440, 330],
  [F_PIXEL.x - 110, F_PIXEL.y - 120, 220, 200],
  ...TRAPS.map((t) => [t.x - 90, t.y - 110, 180, 190] as Box),
  ...F_SHARDS.map((s) => [s.x - 70, s.y - 90, 140, 150] as Box),
];

const inBox = (x: number, y: number, [bx, by, bw, bh]: Box) => x > bx && x < bx + bw && y > by && y < by + bh;

function scatter(seed: number, count: number, minGap: number): [number, number][] {
  const r = rng(seed);
  const out: [number, number][] = [];
  let tries = 0;
  while (out.length < count && tries < count * 40) {
    tries++;
    const x = 70 + r() * (F_WORLD.w - 140);
    const y = 150 + r() * (F_WORLD.h - 220);
    if (KEEP_CLEAR.some((b) => inBox(x, y, b))) continue;
    if (out.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < minGap)) continue;
    out.push([Math.round(x), Math.round(y)]);
  }
  return out;
}

export const F_TREES = scatter(7, 95, 105);
/** Small decorations (mushrooms, bushes, flowers): no collision. */
export const F_DECOR = scatter(31, 70, 60).filter(([x, y]) => !F_TREES.some(([tx, ty]) => Math.hypot(tx - x, ty - y) < 50));
