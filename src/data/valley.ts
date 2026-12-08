/** Content and math for Prediction Valley's three challenges. Everything here is plain JS, with no TensorFlow needed. */
import { gauss, seeded } from "@/lib/tf";

/* ------------------------------------------------------------ linear algebra */

/** Solves A·x = b with Gaussian elimination (A is small and square). */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / d;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}

/** Least squares with a tiny ridge term for numerical stability. Rows of X already include the bias column. */
export function leastSquares(X: number[][], y: number[], ridge = 1e-8): number[] {
  const p = X[0].length;
  const XtX = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => X.reduce((a, r) => a + r[i] * r[j], 0) + (i === j && i > 0 ? ridge : 0)));
  const Xty = Array.from({ length: p }, (_, i) => X.reduce((a, r, k) => a + r[i] * y[k], 0));
  return solve(XtX, Xty);
}

const dot = (w: number[], x: number[]) => w.reduce((a, v, i) => a + v * x[i], 0);
export const mae = (pred: number[], y: number[]) => pred.reduce((a, p, i) => a + Math.abs(p - y[i]), 0) / y.length;

/* ------------------------------------------------------------ Harvest Forecast (feature selection) */

export interface FeatureDef {
  id: string;
  label: string;
  unit: string;
  /** Shown after the forecast: is this clue really related to the harvest? */
  useful: boolean;
  why: string;
}

export const FEATURES: FeatureDef[] = [
  { id: "rain", label: "Rainfall", unit: "mm", useful: true, why: "Crops need water: more rain, bigger harvest." },
  { id: "sun", label: "Sunshine", unit: "h", useful: true, why: "Sunlight powers photosynthesis." },
  { id: "soil", label: "Soil quality", unit: "/10", useful: true, why: "Rich soil feeds the plants." },
  { id: "lucky", label: "Farmer's lucky number", unit: "", useful: false, why: "Pure superstition. It has nothing to do with wheat." },
  { id: "tractor", label: "Tractor color code", unit: "", useful: false, why: "Wheat doesn't care what color the tractor is." },
  { id: "day", label: "Day of the week planted", unit: "", useful: false, why: "Random. Any weekday is as good as another." },
  { id: "birds", label: "Birds spotted", unit: "", useful: false, why: "Looks like it could matter, but in this valley it's just noise." },
];

export interface Field {
  name: string;
  x: Record<string, number>;
  harvest: number; // tons
}

const FIELD_NAMES = ["Amber", "Briar", "Clover", "Dune", "Ember", "Fable", "Glen", "Hollow", "Iris", "Juniper", "Kestrel", "Linden", "Meadow", "Nettle", "Oak", "Pebble", "Quill", "Rye", "Sage", "Thistle", "Umber", "Vale", "Willow", "Yarrow"];

function makeFields(): Field[] {
  const r = seeded(2024);
  return FIELD_NAMES.map((name) => {
    const x = {
      rain: Math.round(300 + r() * 500),
      sun: Math.round(800 + r() * 900),
      soil: Math.round((3 + r() * 7) * 10) / 10,
      lucky: Math.floor(1 + r() * 99),
      tractor: Math.floor(1 + r() * 8),
      day: Math.floor(1 + r() * 7),
      birds: Math.floor(r() * 40),
    };
    const harvest = 0.9 * (x.rain / 100) + 0.45 * (x.sun / 100) + 0.7 * x.soil - 3 + gauss(r) * 0.55;
    return { name, x, harvest: Math.round(Math.max(1, harvest) * 10) / 10 };
  });
}

export const FIELDS = makeFields();
/** The model learns from 12 fields and is checked on the other 12. */
export const TRAIN_FIELDS = FIELDS.slice(0, 12);
export const VALID_FIELDS = FIELDS.slice(12);

const stats = Object.fromEntries(
  FEATURES.map((f) => {
    const v = TRAIN_FIELDS.map((d) => d.x[f.id]);
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1;
    return [f.id, { m, s }];
  }),
);
const row = (d: Field, feats: string[]) => [1, ...feats.map((f) => (d.x[f] - stats[f].m) / stats[f].s)];

export function fitForecast(feats: string[]) {
  const w = leastSquares(TRAIN_FIELDS.map((d) => row(d, feats)), TRAIN_FIELDS.map((d) => d.harvest));
  const predict = (d: Field) => dot(w, row(d, feats));
  const trainPred = TRAIN_FIELDS.map(predict);
  const validPred = VALID_FIELDS.map(predict);
  return {
    trainErr: mae(trainPred, TRAIN_FIELDS.map((d) => d.harvest)),
    validErr: mae(validPred, VALID_FIELDS.map((d) => d.harvest)),
    validPred,
  };
}

/** The best validation error any combination of clues can reach (checked by trying all 128). */
export const BEST_FORECAST_ERR = (() => {
  let best = Infinity;
  for (let mask = 1; mask < 1 << FEATURES.length; mask++) {
    const feats = FEATURES.filter((_, i) => mask & (1 << i)).map((f) => f.id);
    best = Math.min(best, fitForecast(feats).validErr);
  }
  return best;
})();

/** 3 stars needs a near-best forecast with no junk clues: a simpler model that's just as good is the better model. */
export const forecastStars = (err: number, junk: number) => (err <= BEST_FORECAST_ERR * 1.08 && junk === 0 ? 3 : err <= BEST_FORECAST_ERR * 1.6 ? 2 : 1);

/* ------------------------------------------------------------ Curve Fitter (over/underfitting) */

export interface Pt {
  x: number;
  y: number;
}

/** Sunflower height (cm) over 60 days: slow start, growth spurt, then leveling off. */
const growth = (day: number) => 180 / (1 + Math.exp(-(day - 30) / 7)) + 10;

export const CURVE_TRAIN: Pt[] = (() => {
  const r = seeded(42);
  return Array.from({ length: 10 }, (_, i) => {
    const x = 2 + i * 6.2 + (r() - 0.5) * 2;
    return { x, y: growth(x) + gauss(r) * 14 };
  });
})();
export const CURVE_VALID: Pt[] = (() => {
  const r = seeded(13);
  return Array.from({ length: 10 }, (_, i) => {
    const x = 4.5 + i * 5.9 + (r() - 0.5) * 2;
    return { x, y: growth(x) + gauss(r) * 14 };
  });
})();

const toU = (x: number) => (x - 30) / 30; // days 0..60 -> -1..1, keeps high powers well-behaved
const polyRow = (x: number, deg: number) => Array.from({ length: deg + 1 }, (_, i) => toU(x) ** i);

export function fitCurve(deg: number) {
  const w = leastSquares(CURVE_TRAIN.map((p) => polyRow(p.x, deg)), CURVE_TRAIN.map((p) => p.y), 1e-9);
  const f = (x: number) => dot(w, polyRow(x, deg));
  return {
    f,
    trainErr: mae(CURVE_TRAIN.map((p) => f(p.x)), CURVE_TRAIN.map((p) => p.y)),
    validErr: mae(CURVE_VALID.map((p) => f(p.x)), CURVE_VALID.map((p) => p.y)),
  };
}

export const MAX_DEGREE = 9;
export const CURVE_ERRORS = Array.from({ length: MAX_DEGREE + 1 }, (_, d) => fitCurve(d));
export const BEST_DEGREE = CURVE_ERRORS.reduce((best, e, d) => (e.validErr < CURVE_ERRORS[best].validErr ? d : best), 0);
/** Any degree within 10% of the best validation error counts as "the bottom of the U". */
export const isGoodDegree = (d: number) => CURVE_ERRORS[d].validErr <= CURVE_ERRORS[BEST_DEGREE].validErr * 1.1;

/* ------------------------------------------------------------ Orchard Groups (k-means) */

export const ORCHARD: Pt[] = (() => {
  const r = seeded(555);
  // Fruit size (cm) on x, sweetness (0..10) on y. Three kinds of tree, but nobody labeled them.
  const kinds: [number, number, number][] = [[3.2, 7.4, 0.7], [7.6, 6.2, 0.8], [5.4, 2.4, 0.75]];
  return kinds.flatMap(([cx, cy, s]) => Array.from({ length: 18 }, () => ({ x: cx + gauss(r) * s, y: cy + gauss(r) * s })));
})();

export function assign(points: Pt[], centers: Pt[]): number[] {
  return points.map((p) => {
    let best = 0;
    centers.forEach((c, i) => {
      if ((p.x - c.x) ** 2 + (p.y - c.y) ** 2 < (p.x - centers[best].x) ** 2 + (p.y - centers[best].y) ** 2) best = i;
    });
    return best;
  });
}

export function moveCenters(points: Pt[], labels: number[], centers: Pt[]): Pt[] {
  return centers.map((c, i) => {
    const mine = points.filter((_, j) => labels[j] === i);
    if (!mine.length) return c;
    return { x: mine.reduce((a, p) => a + p.x, 0) / mine.length, y: mine.reduce((a, p) => a + p.y, 0) / mine.length };
  });
}

/** Total squared distance from every tree to its center: how "spread out" the groups are. */
export function spread(points: Pt[], labels: number[], centers: Pt[]): number {
  return points.reduce((a, p, j) => a + (p.x - centers[labels[j]].x) ** 2 + (p.y - centers[labels[j]].y) ** 2, 0);
}

/** Runs k-means to convergence from the given starting centers. */
export function kmeans(points: Pt[], start: Pt[]) {
  let centers = start;
  let labels = assign(points, centers);
  for (let i = 0; i < 50; i++) {
    const next = moveCenters(points, labels, centers);
    const nl = assign(points, next);
    centers = next;
    if (nl.every((l, j) => l === labels[j])) break;
    labels = nl;
  }
  return { centers, labels, spread: spread(points, labels, centers) };
}

export const ORCHARD_KINDS = 3;
