import type { MissionRecord, RegionId } from "@/types/game";
import { REGIONS } from "./regions";

export interface Objective {
  id: string;
  label: string;
  hint: string;
  flags: string[];
}

/** A scored mini-game. Its best result is stored in `missions[id]`. */
export interface ChallengeDef {
  id: string;
  title: string;
  baseXp: number;
  xpPerStar: number;
  /** Highest possible score, for "best: x/y" readouts. */
  maxScore: number;
}

export interface MissionDef {
  id: string;
  title: string;
  region: RegionId;
  location: string;
  type: string;
  story: string;
  objectives: Objective[];
  /** Mini-games played during this mission, in order. */
  challenges: string[];
  /** Flag set once the whole mission is done. */
  doneFlag: string;
  /** Extra flag needed before the mission appears (defaults to its region's unlock flag). */
  unlockFlag?: string;
  learning: { concept: string; points: string[] };
}

export const CHALLENGES: Record<string, ChallengeDef> = {
  orientation: { id: "orientation", title: "Rules or Learning?", baseXp: 100, xpPerStar: 25, maxScore: 7 },
  "df-label": { id: "df-label", title: "Label the Samples", baseXp: 120, xpPerStar: 30, maxScore: 12 },
  "df-clean": { id: "df-clean", title: "Data Detective", baseXp: 150, xpPerStar: 35, maxScore: 5 },
};

export const ORIENTATION: MissionDef & ChallengeDef = {
  ...CHALLENGES.orientation,
  id: "orientation",
  title: "First Day at the Academy",
  region: "hub",
  location: "Nexus Academy",
  type: "Exploration + Sorting Challenge",
  story:
    "ORION's knowledge has scattered across NEXUS. Before you can help restore it, Professor Nova wants every new trainer to understand what an AI actually is — and what makes machine learning different.",
  objectives: [
    { id: "nova", label: "Find Professor Nova on the academy steps", hint: "Professor Nova is waiting on the steps north of the plaza. Walk up and press E!", flags: ["met_nova"] },
    { id: "classmates", label: "Meet Pixel and Circuit", hint: "Pixel hangs out by the west gardens. Circuit is near the Mission Board to the east.", flags: ["met_pixel", "met_circuit"] },
    { id: "challenge", label: "Complete the Orientation Challenge at the Mission Board", hint: "The Mission Board is the glowing panel on the east side of the plaza.", flags: ["quiz_done"] },
  ],
  challenges: ["orientation"],
  doneFlag: "quiz_done",
  learning: {
    concept: "AI vs Machine Learning",
    points: [
      "Artificial Intelligence is any machine doing tasks that seem smart.",
      "Some AI follows hand-written rules that a person programmed step by step.",
      "Machine Learning is the kind of AI that learns patterns from examples (data) instead.",
      "An ML model is only as good as the data it learned from — remember BYTE's 'sandwich'.",
    ],
  },
};

export const TRAP_IDS = ["trap-1", "trap-2", "trap-3", "trap-4", "trap-5", "trap-6"] as const;
export const sampleFlag = (trapId: string) => `sample_${trapId}`;

export const SEEDS_OF_DATA: MissionDef = {
  id: "df-1",
  title: "Seeds of Data",
  region: "forest",
  location: "Data Forest",
  type: "Field Work + Labeling + Data Cleaning",
  story:
    "The Data Forest's wildlife cameras feed the AI that keeps the forest in balance — but since ORION fell, nobody has labeled the footage. Echo needs a trainer to collect fresh samples, label them, and clean up the dataset before the Great Data Tree can learn again.",
  objectives: [
    { id: "echo", label: "Meet Echo at the field camp", hint: "Echo's camp is just north-west of the arrival gate. Look for the tent and the lanterns.", flags: ["met_echo"] },
    { id: "samples", label: "Collect samples from 6 camera traps", hint: "Camera traps blink green. Some are across the stream — use the bridge in the middle of the forest!", flags: TRAP_IDS.map(sampleFlag) },
    { id: "label", label: "Label the samples at the Labeling Table", hint: "The Labeling Table is right next to Echo's tent.", flags: ["label_done"] },
    { id: "clean", label: "Clean the dataset at the Great Data Tree", hint: "The Great Data Tree towers over the north of the forest. Cross the bridge and head straight up.", flags: ["clean_done"] },
  ],
  challenges: ["df-label", "df-clean"],
  doneFlag: "forest_restored",
  learning: {
    concept: "Data collection & labeling",
    points: [
      "Machine learning starts with data: lots of real examples of the thing you want the AI to learn.",
      "Labels are the answers we attach to each example. The model learns by matching examples to labels.",
      "Unclear examples (blurry, empty) should be set aside — guessing a label teaches the model wrong things.",
      "Wrong labels, duplicates and corrupted files are 'dirty data'. Cleaning them makes the model smarter.",
      "A balanced dataset has enough examples of every class, so the model doesn't just guess the common one.",
    ],
  },
};

export const MISSIONS: MissionDef[] = [ORIENTATION, SEEDS_OF_DATA];
export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);

/** A mission is available once its region (and its own unlock flag, if any) is open. */
export function missionUnlocked(m: MissionDef, flags: Record<string, boolean>): boolean {
  const flag = m.unlockFlag ?? REGIONS[m.region].unlockFlag;
  return !flag || !!flags[flag];
}

export const objectiveDone = (o: Objective, flags: Record<string, boolean>) => o.flags.every((f) => flags[f]);

export function currentObjective(mission: MissionDef, flags: Record<string, boolean>): Objective | null {
  return mission.objectives.find((o) => !objectiveDone(o, flags)) ?? null;
}

/** The mission to show in the tracker: the current region's, or the first unfinished one. */
export function activeMission(region: RegionId, flags: Record<string, boolean>): MissionDef {
  const open = MISSIONS.filter((m) => !flags[m.doneFlag] && missionUnlocked(m, flags));
  return open.find((m) => m.region === region) ?? open[0] ?? MISSIONS[MISSIONS.length - 1];
}

export const missionComplete = (m: MissionDef, flags: Record<string, boolean>) => !!flags[m.doneFlag];

export function missionStars(m: MissionDef, records: Record<string, MissionRecord>): number {
  const stars = m.challenges.map((c) => (records[c]?.status === "completed" ? records[c].stars : 0));
  if (stars.some((s) => s === 0)) return 0;
  return Math.round(stars.reduce((a, b) => a + b, 0) / stars.length);
}

export function starsForMistakes(mistakes: number): number {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

export function xpPreview(challengeId: string, stars: number, record?: MissionRecord): number {
  const def = CHALLENGES[challengeId];
  const done = record?.status === "completed";
  const prevStars = done ? record.stars : 0;
  return (done ? 0 : def.baseXp) + Math.max(0, stars - prevStars) * def.xpPerStar;
}
