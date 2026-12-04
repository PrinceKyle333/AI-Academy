export interface Objective {
  id: string;
  label: string;
  hint: string;
  flags: string[];
}

export interface MissionDef {
  id: string;
  title: string;
  location: string;
  type: string;
  story: string;
  objectives: Objective[];
  baseXp: number;
  xpPerStar: number;
  learning: { concept: string; points: string[] };
}

export const ORIENTATION: MissionDef = {
  id: "orientation",
  title: "First Day at the Academy",
  location: "Nexus Academy",
  type: "Exploration + Sorting Challenge",
  story:
    "ORION's knowledge has scattered across NEXUS. Before you can help restore it, Professor Nova wants every new trainer to understand what an AI actually is — and what makes machine learning different.",
  objectives: [
    { id: "nova", label: "Find Professor Nova on the academy steps", hint: "Professor Nova is waiting on the steps north of the plaza. Walk up and press E!", flags: ["met_nova"] },
    { id: "classmates", label: "Meet Pixel and Circuit", hint: "Pixel hangs out by the west gardens. Circuit is near the Mission Board to the east.", flags: ["met_pixel", "met_circuit"] },
    { id: "challenge", label: "Complete the Orientation Challenge at the Mission Board", hint: "The Mission Board is the glowing panel on the east side of the plaza.", flags: ["quiz_done"] },
  ],
  baseXp: 100,
  xpPerStar: 25,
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

/** Missions shown on the board as upcoming (their regions arrive in later phases). */
export const UPCOMING_MISSIONS = [
  { id: "df-1", title: "Seeds of Data", location: "Data Forest", concept: "Data collection & labeling" },
  { id: "cc-1", title: "Who Goes There?", location: "Classification City", concept: "Classification" },
  { id: "nn-1", title: "Spark the Neurons", location: "Neural Network Lab", concept: "Neural networks" },
];

export function currentObjective(flags: Record<string, boolean>): Objective | null {
  return ORIENTATION.objectives.find((o) => !o.flags.every((f) => flags[f])) ?? null;
}

export const objectiveDone = (o: Objective, flags: Record<string, boolean>) => o.flags.every((f) => flags[f]);

export function starsForMistakes(mistakes: number): number {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}
