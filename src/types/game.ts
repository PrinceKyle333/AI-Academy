export type HairStyle = "crop" | "spiky" | "long" | "bob" | "buns" | "mohawk" | "ponytail";
export type OutfitStyle = "academy" | "jacket" | "hoodie" | "labcoat" | "ranger" | "trench" | "overalls";
export type AccessoryStyle = "none" | "scarf" | "headphones" | "visor" | "goggles" | "leafcrown" | "neuralband" | "shades" | "halo";

export interface Appearance {
  name: string;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfit: OutfitStyle;
  outfitColor: string;
  accessory: AccessoryStyle;
  accentColor: string;
}

export type ByteMood = "idle" | "happy" | "confused" | "sad" | "excited" | "sleep";

export type SpeakerId = "nova" | "pixel" | "circuit" | "echo" | "sora" | "juniper" | "byte" | "player" | "orion" | "system";

export interface DialogueLine {
  speaker: SpeakerId;
  text: string;
  /** BYTE's expression while this line is shown. */
  mood?: ByteMood;
  /** Scene event fired when this line appears (e.g. "byte_wake"). */
  event?: string;
}

/** Interactables are keyed per region (e.g. "nova", "trap-3", "station"). */
export type InteractableId = string;

export type RegionId = "hub" | "forest" | "city" | "lab" | "valley";

export interface Interactable {
  id: InteractableId;
  label: string;
  verb: string;
  x: number;
  y: number;
  radius: number;
}

export interface MissionRecord {
  status: "available" | "completed";
  stars: number;
  bestScore: number;
  completedAt?: number;
}

export type Unlock = { level: number } | { achievement: string };

export interface CosmeticOption<T extends string> {
  id: T;
  label: string;
  unlock?: Unlock;
}

export type ToastKind = "xp" | "level" | "rank" | "achievement" | "cosmetic" | "shard" | "info" | "sample";

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
}
