import type { AccessoryStyle, Appearance, CosmeticOption, HairStyle, OutfitStyle, Unlock } from "@/types/game";
import { achievementById } from "./achievements";

export const HAIR_STYLES: CosmeticOption<HairStyle>[] = [
  { id: "crop", label: "Crop" },
  { id: "spiky", label: "Spiky" },
  { id: "long", label: "Flowing" },
  { id: "bob", label: "Bob" },
  { id: "buns", label: "Twin Buns" },
  { id: "mohawk", label: "Data Mohawk", unlock: { achievement: "shard_seeker" } },
  { id: "ponytail", label: "Streak Ponytail", unlock: { achievement: "streak_3" } },
];

export const OUTFITS: CosmeticOption<OutfitStyle>[] = [
  { id: "academy", label: "Academy Uniform" },
  { id: "jacket", label: "Field Jacket" },
  { id: "hoodie", label: "Code Hoodie" },
  { id: "labcoat", label: "Lab Coat", unlock: { level: 3 } },
  { id: "ranger", label: "Forest Ranger Vest", unlock: { achievement: "forest_restored" } },
  { id: "trench", label: "Neon Trenchcoat", unlock: { achievement: "city_restored" } },
  { id: "overalls", label: "Valley Overalls", unlock: { achievement: "valley_restored" } },
];

export const ACCESSORIES: CosmeticOption<AccessoryStyle>[] = [
  { id: "none", label: "None" },
  { id: "scarf", label: "Signal Scarf" },
  { id: "headphones", label: "Headphones" },
  { id: "visor", label: "Holo Visor", unlock: { level: 2 } },
  { id: "goggles", label: "Lab Goggles", unlock: { achievement: "perfect_sort" } },
  { id: "leafcrown", label: "Leaf Crown", unlock: { achievement: "forest_seeker" } },
  { id: "neuralband", label: "Neural Headband", unlock: { achievement: "lab_restored" } },
  { id: "shades", label: "City Shades", unlock: { achievement: "city_seeker" } },
  { id: "halo", label: "ORION Halo", unlock: { achievement: "orion_restored" } },
];

export const SKIN_TONES = ["#fde0c8", "#f1c7a5", "#e0a67a", "#c68863", "#a8704e", "#8d5a3c", "#6b4430", "#4a2f22"];
export const HAIR_COLORS = ["#1f1a2e", "#3a2a4a", "#6b3f2a", "#b5651d", "#e8c26a", "#d9def5", "#ff6fb5", "#ff5e3a", "#5ef2ff", "#8b6cff"];
export const OUTFIT_COLORS = ["#3d4fd6", "#2f3b8f", "#7c5cff", "#29c4a9", "#e2557a", "#f29e38", "#3a3f58", "#1f8a70", "#c03f3f", "#5aa9e6"];
export const ACCENT_COLORS = ["#5ef2ff", "#a78bfa", "#ffc857", "#ff7a59", "#5dffb0", "#ff6fb5", "#3d8bff", "#e8ecff"];

export const DEFAULT_APPEARANCE: Appearance = {
  name: "",
  skinTone: "#e0a67a",
  hairStyle: "crop",
  hairColor: "#3a2a4a",
  outfit: "academy",
  outfitColor: "#3d4fd6",
  accessory: "none",
  accentColor: "#5ef2ff",
};

export interface UnlockContext {
  level: number;
  achievements: string[];
}

export function isUnlocked(unlock: Unlock | undefined, ctx: UnlockContext): boolean {
  if (!unlock) return true;
  if ("level" in unlock) return ctx.level >= unlock.level;
  return ctx.achievements.includes(unlock.achievement);
}

export function describeUnlock(unlock: Unlock): string {
  if ("level" in unlock) return `Reach level ${unlock.level}`;
  return `Achievement: ${achievementById(unlock.achievement)?.title ?? unlock.achievement}`;
}

/** Labels of all cosmetics currently unlocked (used to detect new unlocks). */
export function unlockedCosmeticLabels(ctx: UnlockContext): string[] {
  return [...HAIR_STYLES, ...OUTFITS, ...ACCESSORIES]
    .filter((o) => o.unlock && isUnlocked(o.unlock, ctx))
    .map((o) => o.label);
}

export function randomAppearance(name: string, ctx: UnlockContext): Appearance {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const avail = <T extends string>(opts: CosmeticOption<T>[]) => opts.filter((o) => isUnlocked(o.unlock, ctx)).map((o) => o.id);
  return {
    name,
    skinTone: pick(SKIN_TONES),
    hairStyle: pick(avail(HAIR_STYLES)),
    hairColor: pick(HAIR_COLORS),
    outfit: pick(avail(OUTFITS)),
    outfitColor: pick(OUTFIT_COLORS),
    accessory: pick(avail(ACCESSORIES)),
    accentColor: pick(ACCENT_COLORS),
  };
}
