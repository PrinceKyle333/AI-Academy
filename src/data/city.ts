/** Content for Classification City's three classifiers. */
import { seeded } from "@/lib/tf";

/* ------------------------------------------------------------ Parcel Sorter (decision tree) */

export type Dock = "air" | "freight" | "care";
export const DOCKS: Record<Dock, { label: string; color: string }> = {
  air: { label: "Air Mail", color: "#5ef2ff" },
  freight: { label: "Freight", color: "#ffc857" },
  care: { label: "Care Desk", color: "#ff6fb5" },
};

export interface Parcel {
  id: string;
  weight: number;
  fragile: boolean;
  large: boolean;
  tag: "red" | "blue" | "green";
  tube: boolean;
  dock: Dock;
}

/** The city's real sorting rule, which the player's tree has to rediscover from examples. */
const trueDock = (p: Omit<Parcel, "dock" | "id">): Dock => (p.fragile ? "care" : p.weight >= 5 ? "freight" : "air");

function makeParcels(seed: number, n: number, prefix: string): Parcel[] {
  const r = seeded(seed);
  const tags = ["red", "blue", "green"] as const;
  return Array.from({ length: n }, (_, i) => {
    const heavy = i % 3 === 0 || r() < 0.3;
    const weight = Math.round((heavy ? 5 + r() * 9 : 0.3 + r() * 4.4) * 10) / 10;
    // Size usually follows weight, but not always: a tempting, imperfect clue.
    const large = r() < (heavy ? 0.75 : 0.25);
    const base = { weight, fragile: i % 4 === 1 || r() < 0.12, large, tag: tags[Math.floor(r() * 3)], tube: r() < 0.3 };
    return { ...base, id: `${prefix}${i + 1}`, dock: trueDock(base) };
  });
}

export const TRAIN_PARCELS = makeParcels(7, 16, "P");
export const TEST_PARCELS = makeParcels(31, 12, "N");

export interface Question {
  id: string;
  label: string;
  test: (p: Parcel) => boolean;
}

export const QUESTIONS: Question[] = [
  { id: "fragile", label: "Is it fragile?", test: (p) => p.fragile },
  { id: "w5", label: "Weight ≥ 5 kg?", test: (p) => p.weight >= 5 },
  { id: "w2", label: "Weight ≥ 2 kg?", test: (p) => p.weight >= 2 },
  { id: "large", label: "Is it large?", test: (p) => p.large },
  { id: "red", label: "Red label?", test: (p) => p.tag === "red" },
  { id: "tube", label: "Tube-shaped?", test: (p) => p.tube },
];
export const questionById = (id: string | null) => QUESTIONS.find((q) => q.id === id) ?? null;

/* ------------------------------------------------------------ Census Kiosk (k nearest neighbors) */

export type Guild = "garden" | "code" | "music";
export const GUILDS: Record<Guild, { label: string; color: string }> = {
  garden: { label: "Gardeners", color: "#5dffb0" },
  code: { label: "Coders", color: "#5ef2ff" },
  music: { label: "Musicians", color: "#ff6fb5" },
};

export interface Citizen {
  x: number; // hours outdoors per week (0..20)
  y: number; // hours at a screen per week (0..20)
  guild: Guild;
}

/** Known citizens: three loose neighborhoods with a few people living "in the wrong place". */
export const CITIZENS: Citizen[] = (() => {
  const r = seeded(99);
  const centers: Record<Guild, [number, number]> = { garden: [15, 4], code: [4, 15], music: [13, 14] };
  const out: Citizen[] = [];
  (Object.keys(centers) as Guild[]).forEach((g) => {
    for (let i = 0; i < 11; i++) {
      const [cx, cy] = centers[g];
      out.push({ x: Math.max(0.5, Math.min(19.5, cx + (r() - 0.5) * 7)), y: Math.max(0.5, Math.min(19.5, cy + (r() - 0.5) * 7)), guild: g });
    }
  });
  // Outliers: one musician deep in coder land, one coder among the gardeners.
  out.push({ x: 5.5, y: 13.2, guild: "music" }, { x: 13.6, y: 5.6, guild: "code" });
  return out;
})();

/** Newcomers to classify. The answer is what the 5 nearest neighbors vote for. */
export interface Newcomer {
  name: string;
  x: number;
  y: number;
  note: string;
}
export const NEWCOMERS: Newcomer[] = [
  { name: "Ada", x: 3.6, y: 17, note: "Spends most evenings on a laptop." },
  { name: "Basil", x: 16.5, y: 2.6, note: "Has dirt under every fingernail." },
  { name: "Cleo", x: 12.4, y: 15.2, note: "Practices with headphones on a tablet." },
  { name: "Dex", x: 5.4, y: 13.6, note: "Right next to that lone musician. Watch k = 1!" },
  { name: "Elm", x: 9.2, y: 9.6, note: "Right in the middle of town. Tricky." },
  { name: "Fen", x: 13.3, y: 5.9, note: "Next door to the coder who loves gardens." },
];

export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export function nearest(p: { x: number; y: number }, k: number) {
  return [...CITIZENS].sort((a, b) => dist(a, p) - dist(b, p)).slice(0, k);
}

export function vote(p: { x: number; y: number }, k: number): Guild {
  const counts: Record<Guild, number> = { garden: 0, code: 0, music: 0 };
  const near = nearest(p, k);
  near.forEach((c) => counts[c.guild]++);
  const best = Math.max(...Object.values(counts));
  // Ties go to the closest neighbor among the tied guilds.
  return near.find((c) => counts[c.guild] === best)!.guild;
}

/* ------------------------------------------------------------ Spam Filter (threshold + confusion matrix) */

export interface Message {
  id: number;
  from: string;
  text: string;
  spam: boolean;
  /** The filter model's spam score, 0..1. */
  score: number;
}

export const MESSAGES: Message[] = [
  { id: 1, from: "Grandma Iris", text: "Happy birthday sweetie!! Call me 💕", spam: false, score: 0.08 },
  { id: 2, from: "PR1ZE-CENTER", text: "YOU WON 1,000,000 credits!!! Click NOW", spam: true, score: 0.97 },
  { id: 3, from: "Coach Rae", text: "Practice moved to 5pm, bring water", spam: false, score: 0.12 },
  { id: 4, from: "NEXUS Bank", text: "Your statement for this month is ready", spam: false, score: 0.41 },
  { id: 5, from: "deals4u", text: "Cheap glowberries!!! limited offer, act fast", spam: true, score: 0.88 },
  { id: 6, from: "Pixel", text: "omg FREE pizza in the lab right now!!!", spam: false, score: 0.66 },
  { id: 7, from: "Securty Team", text: "Confirm your password here to avoid suspension", spam: true, score: 0.79 },
  { id: 8, from: "Library", text: "Your book is due in 3 days", spam: false, score: 0.18 },
  { id: 9, from: "Lucky Draw", text: "Congrats, you've been selected for a gift card", spam: true, score: 0.72 },
  { id: 10, from: "City Hall", text: "Reminder: Sorter maintenance tonight", spam: false, score: 0.27 },
  { id: 11, from: "crypto_king", text: "Double your credits in 24h, guaranteed", spam: true, score: 0.91 },
  { id: 12, from: "Echo", text: "New camera photos are in. Want to look?", spam: false, score: 0.22 },
  { id: 13, from: "unknown", text: "hi", spam: true, score: 0.38 },
  { id: 14, from: "Shop Rewards", text: "You have 120 unused points expiring soon", spam: false, score: 0.58 },
  { id: 15, from: "Prince of Data", text: "I need your help moving 10M credits", spam: true, score: 0.84 },
  { id: 16, from: "Circuit", text: "Lab results: your model beat mine. Don't tell anyone.", spam: false, score: 0.15 },
  { id: 17, from: "Weight Loss Pro", text: "Lose 10 kg in 3 days with this one trick", spam: true, score: 0.69 },
  { id: 18, from: "Nova", text: "Proud of you. Keep going.", spam: false, score: 0.05 },
  { id: 19, from: "Delivery", text: "Your parcel is waiting, pay a small fee here", spam: true, score: 0.62 },
  { id: 20, from: "Juniper", text: "Come visit the valley when the gate opens!", spam: false, score: 0.31 },
];

export function confusion(threshold: number) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const m of MESSAGES) {
    const blocked = m.score >= threshold;
    if (blocked && m.spam) tp++;
    else if (blocked && !m.spam) fp++;
    else if (!blocked && m.spam) fn++;
    else tn++;
  }
  const spamTotal = tp + fn;
  return { tp, fp, tn, fn, caught: tp / spamTotal, accuracy: (tp + tn) / MESSAGES.length };
}

/** Targets for the three filter goals. */
export const FILTER_GOALS = {
  /** Catch at least this share of spam. */
  catchAll: 0.85,
  /** Block no real messages... */
  safe: 0,
  /** ...while still catching at least this much spam. */
  balancedCatch: 0.7,
  /** Overall accuracy target. */
  accuracy: 0.9,
};
