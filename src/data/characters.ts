import type { Appearance, SpeakerId } from "@/types/game";

export interface CharacterDef {
  id: SpeakerId;
  name: string;
  title: string;
  color: string;
  appearance?: Appearance;
}

export const CHARACTERS: Record<Exclude<SpeakerId, "player">, CharacterDef> = {
  nova: {
    id: "nova",
    name: "Professor Nova",
    title: "Academy Director",
    color: "#a78bfa",
    appearance: {
      name: "Nova", skinTone: "#c68863", hairStyle: "long", hairColor: "#d9def5",
      outfit: "labcoat", outfitColor: "#7c5cff", accessory: "visor", accentColor: "#5ef2ff",
    },
  },
  pixel: {
    id: "pixel",
    name: "Pixel",
    title: "Computer Vision Student",
    color: "#ff6fb5",
    appearance: {
      name: "Pixel", skinTone: "#f1c7a5", hairStyle: "buns", hairColor: "#ff6fb5",
      outfit: "hoodie", outfitColor: "#29c4a9", accessory: "goggles", accentColor: "#ffc857",
    },
  },
  circuit: {
    id: "circuit",
    name: "Circuit",
    title: "Neural Network Student",
    color: "#ff7a59",
    appearance: {
      name: "Circuit", skinTone: "#8d5a3c", hairStyle: "spiky", hairColor: "#ff5e3a",
      outfit: "jacket", outfitColor: "#2f3b8f", accessory: "headphones", accentColor: "#ff5e3a",
    },
  },
  echo: {
    id: "echo",
    name: "Echo",
    title: "Researcher",
    color: "#8f9bd0",
    appearance: {
      name: "Echo", skinTone: "#a8704e", hairStyle: "bob", hairColor: "#1f1a2e",
      outfit: "jacket", outfitColor: "#1a1d33", accessory: "visor", accentColor: "#a78bfa",
    },
  },
  sora: {
    id: "sora",
    name: "Sora",
    title: "City Systems Engineer",
    color: "#ff8fcf",
    appearance: {
      name: "Sora", skinTone: "#e0a47a", hairStyle: "mohawk", hairColor: "#5ef2ff",
      outfit: "trench", outfitColor: "#3a1f5e", accessory: "shades", accentColor: "#ff6fb5",
    },
  },
  juniper: {
    id: "juniper",
    name: "Juniper",
    title: "Valley Forecaster",
    color: "#ffd166",
    appearance: {
      name: "Juniper", skinTone: "#6b4430", hairStyle: "ponytail", hairColor: "#e8b04a",
      outfit: "overalls", outfitColor: "#3d6fb8", accessory: "scarf", accentColor: "#ffc857",
    },
  },
  byte: { id: "byte", name: "BYTE", title: "AI Companion", color: "#5ef2ff" },
  orion: { id: "orion", name: "ORION", title: "Central Intelligence", color: "#ff5e7a" },
  system: { id: "system", name: "System", title: "", color: "#8f9bd0" },
};
