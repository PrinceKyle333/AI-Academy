import type { Interactable } from "@/types/game";

export const WORLD = { w: 2400, h: 1800 };
export const PLAZA = { x: 1200, y: 900, r: 270 };
export const SPAWN = { x: 1200, y: 1260 };
/** Where travelers appear when they come back through the World Gate. */
export const ARRIVAL = { x: 1200, y: 1330 };

export const ACADEMY = { x: 1200, y: 545 };
export const DORM = { x: 470, y: 975 };
export const BOARD = { x: 1800, y: 905 };
export const GATE = { x: 1200, y: 1715 };

export const NPC_POS = {
  nova: { x: 1060, y: 650 },
  pixel: { x: 760, y: 1120 },
  circuit: { x: 1640, y: 1060 },
} as const;
export const BYTE_POD = { x: 1130, y: 640 };

export const SHARDS = [
  { id: "shard-garden", x: 250, y: 1580 },
  { id: "shard-roof", x: 2170, y: 330 },
  { id: "shard-grove", x: 1990, y: 1600 },
];

export const PATHS = [
  // x, y, w, h
  { x: 1120, y: 545, w: 160, h: 110 }, // academy steps -> plaza
  { x: 470, y: 960, w: 480, h: 80 }, // west to dorm
  { x: 1450, y: 945, w: 470, h: 80 }, // east to board
  { x: 1160, y: 1150, w: 80, h: 560 }, // south to gate
];

export const INTERACTABLES: Interactable[] = [
  { id: "nova", label: "Professor Nova", verb: "Talk to", x: NPC_POS.nova.x, y: NPC_POS.nova.y, radius: 105 },
  { id: "pixel", label: "Pixel", verb: "Talk to", x: NPC_POS.pixel.x, y: NPC_POS.pixel.y, radius: 105 },
  { id: "circuit", label: "Circuit", verb: "Talk to", x: NPC_POS.circuit.x, y: NPC_POS.circuit.y, radius: 105 },
  { id: "board", label: "Mission Board", verb: "Open", x: BOARD.x, y: BOARD.y + 40, radius: 130 },
  { id: "orion", label: "ORION Signal", verb: "Inspect", x: PLAZA.x, y: PLAZA.y, radius: 140 },
  { id: "dorm", label: "Dormitory Wardrobe", verb: "Enter", x: DORM.x, y: DORM.y + 30, radius: 110 },
  { id: "academy", label: "Lecture Halls", verb: "Inspect", x: ACADEMY.x, y: ACADEMY.y + 30, radius: 85 },
  { id: "gate", label: "World Gate", verb: "Use", x: GATE.x, y: GATE.y - 50, radius: 120 },
];

export const TREES: [number, number][] = [
  [200, 420], [340, 580], [150, 780], [760, 700], [830, 620], [1560, 560], [1690, 710], [2010, 570], [2250, 740],
  [2110, 1130], [2270, 1330], [1560, 1290], [1720, 1440], [830, 1320], [640, 1440], [390, 1310], [170, 1180],
  [960, 1560], [1450, 1560], [2290, 190], [1890, 250], [560, 250], [130, 1660], [2260, 1680], [930, 1260],
  [420, 1700], [700, 1640], [1640, 1700], [2000, 900], [2230, 980], [320, 160], [780, 330], [1680, 330], [70, 990],
];

export const LAMPS: [number, number][] = [
  [960, 690], [1440, 690], [960, 1110], [1440, 1110], [880, 930], [880, 1070], [1520, 930], [1520, 1070],
  [1130, 1300], [1270, 1300],
];
