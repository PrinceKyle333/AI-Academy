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
  "lab-vision": { id: "lab-vision", title: "Vision Bench", baseXp: 160, xpPerStar: 40, maxScore: 100 },
  "lab-regress": { id: "lab-regress", title: "Prediction Console", baseXp: 160, xpPerStar: 40, maxScore: 3 },
  "lab-forge": { id: "lab-forge", title: "Network Forge", baseXp: 180, xpPerStar: 45, maxScore: 3 },
  "cc-tree": { id: "cc-tree", title: "Parcel Sorter", baseXp: 170, xpPerStar: 40, maxScore: 100 },
  "cc-knn": { id: "cc-knn", title: "Census Kiosk", baseXp: 170, xpPerStar: 40, maxScore: 6 },
  "cc-filter": { id: "cc-filter", title: "Spam Filter", baseXp: 180, xpPerStar: 45, maxScore: 3 },
  "pv-forecast": { id: "pv-forecast", title: "Harvest Forecast", baseXp: 180, xpPerStar: 45, maxScore: 100 },
  "pv-curve": { id: "pv-curve", title: "Curve Fitter", baseXp: 180, xpPerStar: 45, maxScore: 3 },
  "pv-cluster": { id: "pv-cluster", title: "Orchard Groups", baseXp: 180, xpPerStar: 45, maxScore: 3 },
  "core-pipeline": { id: "core-pipeline", title: "Rebooting ORION", baseXp: 250, xpPerStar: 60, maxScore: 12 },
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

export const SPARK_THE_NEURONS: MissionDef = {
  id: "nn-1",
  title: "Spark the Neurons",
  region: "lab",
  location: "Neural Network Lab",
  type: "Real Model Training (TensorFlow.js)",
  story:
    "Deep under the academy, the Neural Network Lab went dark when ORION fell. Circuit has a plan to restart it: train three real models — one that sees, one that predicts, and one you design yourself. Every model you train sends a spark into the lab's great Neural Core.",
  objectives: [
    { id: "circuit", label: "Find Circuit in the lab atrium", hint: "Circuit is waiting just north of the World Gate, next to the Neural Core.", flags: ["lab_circuit"] },
    { id: "vision", label: "Train an image classifier at the Vision Bench", hint: "The Vision Bench is in the west wing — look for the pink screen full of pixels.", flags: ["vision_done"] },
    { id: "regress", label: "Train a prediction model at the Prediction Console", hint: "The Prediction Console is in the east wing, under the golden chart screen.", flags: ["regress_done"] },
    { id: "forge", label: "Design a neural network at the Network Forge", hint: "The Network Forge is at the far north end of the lab, behind the Neural Core.", flags: ["forge_done"] },
  ],
  challenges: ["lab-vision", "lab-regress", "lab-forge"],
  doneFlag: "lab_restored",
  learning: {
    concept: "Training neural networks",
    points: [
      "A model learns by looking at examples over and over. Each full pass through the data is an epoch.",
      "Loss measures how wrong the model is. Training is the process of pushing the loss down.",
      "Validation data is a practice exam the model never trains on. It shows whether the model really learned.",
      "The learning rate is the size of each correction step. Too small is slow; too big and training explodes.",
      "Neurons are stacked in layers. Hidden layers let a network learn curvy, complicated patterns.",
    ],
  },
};

export const WHO_GOES_THERE: MissionDef = {
  id: "cc-1",
  title: "Who Goes There?",
  region: "city",
  location: "Classification City",
  type: "Decision Trees + Nearest Neighbors + Evaluation",
  story:
    "Classification City runs on sorting: parcels, citizens, messages. Since ORION fell, the City Sorter has been putting everything in the wrong place. Sora, the city's systems engineer, needs a trainer to rebuild its three classifiers before the city grinds to a halt.",
  objectives: [
    { id: "sora", label: "Meet Sora in the central plaza", hint: "Sora is standing next to the City Sorter tower in the middle of the plaza.", flags: ["city_sora"] },
    { id: "tree", label: "Build a decision tree at the Sorting Office", hint: "The Sorting Office is on the west side of the plaza. Look for the conveyor belt full of parcels.", flags: ["tree_done"] },
    { id: "knn", label: "Classify newcomers at the Census Kiosk", hint: "The Census Kiosk is on the east side of the plaza, under the glowing map screen.", flags: ["knn_done"] },
    { id: "filter", label: "Tune the spam filter at the Message Tower", hint: "The Message Tower is the tall antenna at the north end of the city.", flags: ["filter_done"] },
  ],
  challenges: ["cc-tree", "cc-knn", "cc-filter"],
  doneFlag: "city_restored",
  learning: {
    concept: "Classification",
    points: [
      "Classification means sorting things into categories (classes), like 'spam' or 'not spam'.",
      "Features are the clues a model looks at: weight, size, color, words in a message.",
      "A decision tree asks yes/no questions about features, one after another, until it reaches an answer.",
      "Nearest neighbors classifies something new by looking at the most similar examples it already knows.",
      "Accuracy isn't everything: you also have to decide which mistakes are worse.",
    ],
  },
};

export const TOMORROWS_HARVEST: MissionDef = {
  id: "pv-1",
  title: "Tomorrow's Harvest",
  region: "valley",
  location: "Prediction Valley",
  type: "Features + Overfitting + Clustering",
  story:
    "Prediction Valley feeds all of NEXUS, and its farmers plan every season with forecasts. With ORION gone, the forecasts are wild guesses. Juniper, the valley's forecaster, needs help choosing good clues, fitting honest curves and finding patterns nobody labeled.",
  objectives: [
    { id: "juniper", label: "Meet Juniper at the farmhouse", hint: "Juniper's farmhouse is just north of the World Gate, by the big windmill.", flags: ["valley_juniper"] },
    { id: "forecast", label: "Pick the right clues at the Weather Station", hint: "The Weather Station is on the western hill. It has a spinning anemometer on top.", flags: ["forecast_done"] },
    { id: "curve", label: "Fit the growth curve at the Old Observatory", hint: "The Old Observatory is on the eastern ridge, past the wheat fields.", flags: ["curve_done"] },
    { id: "cluster", label: "Group the orchard at the Orchard Barn", hint: "The Orchard Barn is at the north end of the valley, past the river bridge.", flags: ["cluster_done"] },
  ],
  challenges: ["pv-forecast", "pv-curve", "pv-cluster"],
  doneFlag: "valley_restored",
  learning: {
    concept: "Prediction & patterns",
    points: [
      "Good predictions need good features: clues that are actually related to what you're predicting.",
      "Adding useless features can make a model worse, because it starts learning noise.",
      "Overfitting means memorizing the training data, wiggles and all, and failing on new data.",
      "Underfitting means the model is too simple to capture the real pattern.",
      "Clustering finds groups in data that has no labels at all. That's unsupervised learning.",
    ],
  },
};

export const REBOOTING_ORION: MissionDef = {
  id: "core-1",
  title: "Rebooting ORION",
  region: "hub",
  location: "Nexus Academy · ORION Signal",
  type: "Finale: the full machine learning pipeline",
  story:
    "Every region is restored, and ORION's knowledge clusters are back. But knowledge isn't enough: ORION has to remember how to learn. Professor Nova needs you to rebuild ORION's learning pipeline, step by step, using everything you've learned.",
  objectives: [
    { id: "nova", label: "Report to Professor Nova", hint: "Professor Nova is on the academy steps, as always.", flags: ["finale_nova"] },
    { id: "pipeline", label: "Rebuild ORION's learning pipeline at the ORION Signal", hint: "The ORION Signal is the hologram in the middle of the academy plaza.", flags: ["pipeline_done"] },
    { id: "reboot", label: "Reboot ORION", hint: "Watch ORION come back online!", flags: ["orion_restored"] },
  ],
  challenges: ["core-pipeline"],
  doneFlag: "orion_restored",
  unlockFlag: "valley_restored",
  learning: {
    concept: "The machine learning pipeline",
    points: [
      "Every ML project follows the same loop: define the problem, collect data, label and clean it, split it, train, evaluate, then deploy and keep watching.",
      "Pick the right tool: classification for categories, regression for numbers, clustering for finding groups, and plain rules when the logic is simple.",
      "Never test a model on the data it trained on.",
      "A model in the real world needs watching: the world changes, and models go stale.",
    ],
  },
};

export const MISSIONS: MissionDef[] = [ORIENTATION, SEEDS_OF_DATA, SPARK_THE_NEURONS, WHO_GOES_THERE, TOMORROWS_HARVEST, REBOOTING_ORION];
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
