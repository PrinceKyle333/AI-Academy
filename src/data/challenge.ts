export type SortBin = "rules" | "learns";

export interface SortCard {
  id: string;
  title: string;
  description: string;
  answer: SortBin;
  explain: string;
}

/** Orientation Challenge: is this AI following hand-written rules, or learning from data? */
export const SORT_CARDS: SortCard[] = [
  {
    id: "thermostat",
    title: "Smart Thermostat",
    description: "IF the room is below 20°C, THEN turn the heater on.",
    answer: "rules",
    explain: "A person wrote that exact rule. It will never change unless someone rewrites it.",
  },
  {
    id: "spam",
    title: "Spam Filter",
    description: "Studied 10,000 emails labeled 'spam' or 'not spam' and now spots new spam on its own.",
    answer: "learns",
    explain: "Nobody wrote the spam rules — the model found patterns in labeled examples. That's machine learning!",
  },
  {
    id: "traffic",
    title: "Traffic Light",
    description: "Switches from red to green every 60 seconds, no matter what.",
    answer: "rules",
    explain: "A fixed timer is a hand-written rule. It doesn't learn from traffic at all.",
  },
  {
    id: "music",
    title: "Song Recommender",
    description: "Suggests new songs based on millions of listening histories from people with similar taste.",
    answer: "learns",
    explain: "It learns which songs tend to go together from huge amounts of listening data.",
  },
  {
    id: "faces",
    title: "Photo Tagger",
    description: "After seeing thousands of labeled face photos, it can recognize faces it has never seen.",
    answer: "learns",
    explain: "Recognizing new faces from examples is classic machine learning — computer vision!",
  },
  {
    id: "chess",
    title: "Old-School Chess Bot",
    description: "Checks every possible move using a scoring formula that programmers carefully wrote by hand.",
    answer: "rules",
    explain: "Tricky! It's AI — it plays smart chess — but it follows human-written rules. Not all AI is machine learning.",
  },
  {
    id: "weather",
    title: "Rain Predictor",
    description: "Looked at 20 years of weather records to learn when rain is likely tomorrow.",
    answer: "learns",
    explain: "Learning from historical data to predict the future is machine learning (you'll do this in Prediction Valley!).",
  },
];

export const BIN_LABELS: Record<SortBin, { title: string; sub: string }> = {
  rules: { title: "Hand-Written Rules", sub: "A person programmed every step" },
  learns: { title: "Learns From Data", sub: "Finds patterns in examples" },
};
