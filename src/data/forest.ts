/** Content for the Data Forest mini-games. */

export type Critter = "bird" | "rabbit" | "squirrel";
export type LabelBin = Critter | "unclear";

/** How a camera-trap snapshot is drawn. Positions are % of the frame. */
export interface Snapshot {
  critter: Critter | null;
  x: number;
  y: number;
  size: number;
  rot?: number;
  night?: boolean;
  blur?: boolean;
  /** Drawn partly outside the frame. */
  crop?: boolean;
  /** Visual noise, for corrupted files. */
  glitch?: boolean;
  cam: string;
  time: string;
}

export interface LabelCard {
  id: string;
  shot: Snapshot;
  answer: LabelBin;
  explain: string;
}

export const LABEL_BINS: { id: LabelBin; title: string; key: string }[] = [
  { id: "bird", title: "Bird", key: "1" },
  { id: "rabbit", title: "Rabbit", key: "2" },
  { id: "squirrel", title: "Squirrel", key: "3" },
  { id: "unclear", title: "Unclear", key: "4" },
];

export const LABEL_CARDS: LabelCard[] = [
  {
    id: "l1", answer: "bird",
    shot: { critter: "bird", x: 48, y: 42, size: 34, cam: "CAM-1", time: "07:12" },
    explain: "A clear daytime shot. Easy label — and easy examples are still valuable training data.",
  },
  {
    id: "l2", answer: "rabbit",
    shot: { critter: "rabbit", x: 58, y: 62, size: 36, night: true, cam: "CAM-4", time: "23:48" },
    explain: "Night-vision makes everything green, but the long ears give it away. Models need night examples too, or they'll fail after dark!",
  },
  {
    id: "l3", answer: "unclear",
    shot: { critter: "squirrel", x: 50, y: 50, size: 40, blur: true, cam: "CAM-2", time: "12:03" },
    explain: "Too blurry to be sure. A guessed label could be wrong — and a wrong label teaches the model a mistake. Set it aside.",
  },
  {
    id: "l4", answer: "squirrel",
    shot: { critter: "squirrel", x: 90, y: 55, size: 38, crop: true, cam: "CAM-6", time: "15:31" },
    explain: "Only half of it is in frame, but that bushy tail is unmistakable. Partial views help a model recognize things from any angle.",
  },
  {
    id: "l5", answer: "bird",
    shot: { critter: "bird", x: 74, y: 22, size: 14, cam: "CAM-3", time: "09:40" },
    explain: "Tiny and far away — but it's clearly a bird. Small examples teach the model that size doesn't change what something is.",
  },
  {
    id: "l6", answer: "unclear",
    shot: { critter: null, x: 0, y: 0, size: 0, cam: "CAM-5", time: "04:17" },
    explain: "Nothing there! Wind probably triggered the camera. An empty frame labeled 'rabbit' would really confuse the model.",
  },
  {
    id: "l7", answer: "rabbit",
    shot: { critter: "rabbit", x: 36, y: 64, size: 32, rot: -8, cam: "CAM-1", time: "18:22" },
    explain: "A rabbit mid-hop. Clear shot, clear label.",
  },
  {
    id: "l8", answer: "squirrel",
    shot: { critter: "squirrel", x: 44, y: 46, size: 30, night: true, cam: "CAM-2", time: "21:09" },
    explain: "A squirrel out late! Night-vision again — look at the shape, not the colors.",
  },
  {
    id: "l9", answer: "bird",
    shot: { critter: "bird", x: 8, y: 40, size: 34, crop: true, rot: 10, cam: "CAM-4", time: "06:55" },
    explain: "Flying out of frame, but the wing and beak are clear enough to label.",
  },
  {
    id: "l10", answer: "unclear",
    shot: { critter: "rabbit", x: 62, y: 60, size: 36, blur: true, night: true, cam: "CAM-6", time: "02:30" },
    explain: "Dark AND blurry. Could be a rabbit, could be a rock. When in doubt, leave it out!",
  },
  {
    id: "l11", answer: "squirrel",
    shot: { critter: "squirrel", x: 30, y: 34, size: 26, rot: 12, cam: "CAM-3", time: "11:14" },
    explain: "Climbing a branch. A clear squirrel from an unusual angle — great variety for the dataset.",
  },
  {
    id: "l12", answer: "rabbit",
    shot: { critter: "rabbit", x: 70, y: 70, size: 22, cam: "CAM-5", time: "16:48" },
    explain: "Small, but those ears and that fluffy tail are classic rabbit.",
  },
];

/* ---------------- Data Detective ---------------- */

export type Flaw = "mislabeled" | "duplicate" | "corrupt";

export interface DatasetEntry {
  id: string;
  file: string;
  label: Critter;
  shot: Snapshot;
  flaw?: Flaw;
  explain?: string;
}

export const FLAW_INFO: Record<Flaw, { title: string; lesson: string }> = {
  mislabeled: { title: "Wrong label", lesson: "The picture and the label disagree. The model would learn the wrong answer." },
  duplicate: { title: "Duplicate", lesson: "The exact same file appears twice, so the model over-learns that one example." },
  corrupt: { title: "Corrupted file", lesson: "The image data is broken. There's nothing useful to learn from it." },
};

export const DATASET: DatasetEntry[] = [
  { id: "d1", file: "img_0041", label: "bird", shot: { critter: "bird", x: 50, y: 44, size: 32, cam: "CAM-1", time: "07:12" } },
  { id: "d2", file: "img_0042", label: "squirrel", shot: { critter: "rabbit", x: 52, y: 60, size: 34, cam: "CAM-4", time: "13:20" }, flaw: "mislabeled", explain: "That's a rabbit labeled 'squirrel'." },
  { id: "d3", file: "img_0043", label: "rabbit", shot: { critter: "rabbit", x: 40, y: 62, size: 30, rot: -6, cam: "CAM-1", time: "18:22" } },
  { id: "d4", file: "img_0044", label: "squirrel", shot: { critter: "squirrel", x: 46, y: 46, size: 30, cam: "CAM-2", time: "10:05" } },
  { id: "d5", file: "img_0045", label: "bird", shot: { critter: "bird", x: 60, y: 30, size: 22, cam: "CAM-3", time: "08:41" } },
  { id: "d6", file: "img_0046", label: "rabbit", shot: { critter: "rabbit", x: 50, y: 56, size: 34, cam: "CAM-5", time: "14:02" }, flaw: "corrupt", explain: "The image data is scrambled — the file is corrupted." },
  { id: "d7", file: "img_0047", label: "squirrel", shot: { critter: "squirrel", x: 36, y: 40, size: 28, rot: 10, cam: "CAM-6", time: "15:31" } },
  { id: "d8", file: "img_0041", label: "bird", shot: { critter: "bird", x: 50, y: 44, size: 32, cam: "CAM-1", time: "07:12" }, flaw: "duplicate", explain: "Same file name, same camera, same second as img_0041. It's a copy." },
  { id: "d9", file: "img_0049", label: "bird", shot: { critter: "squirrel", x: 56, y: 50, size: 32, night: true, cam: "CAM-2", time: "21:09" }, flaw: "mislabeled", explain: "Bushy tail, no wings: that's a squirrel labeled 'bird'." },
  { id: "d10", file: "img_0050", label: "rabbit", shot: { critter: "rabbit", x: 64, y: 66, size: 26, night: true, cam: "CAM-4", time: "23:48" } },
  { id: "d11", file: "img_0051", label: "bird", shot: { critter: "bird", x: 30, y: 36, size: 30, rot: 8, cam: "CAM-3", time: "06:55" } },
  { id: "d12", file: "img_0052", label: "squirrel", shot: { critter: "squirrel", x: 58, y: 52, size: 24, cam: "CAM-5", time: "11:14" } },
];

export const FLAW_COUNT = DATASET.filter((d) => d.flaw).length;

/** Class counts of the full forest dataset (after cleaning), before and after collecting more rabbits. */
export const BALANCE_BEFORE: Record<Critter, number> = { bird: 46, rabbit: 6, squirrel: 38 };
export const BALANCE_AFTER: Record<Critter, number> = { bird: 46, rabbit: 41, squirrel: 38 };

export const BALANCE_QUESTION = {
  prompt: "BYTE trained on the cleaned dataset, but it keeps calling rabbits 'bird' or 'squirrel'. Look at the chart. What's wrong?",
  options: [
    { id: "a", text: "Rabbits hop too fast for the cameras.", correct: false },
    { id: "b", text: "There are far fewer rabbit examples. The dataset is unbalanced.", correct: true },
    { id: "c", text: "BYTE needs a bigger screen to see rabbits.", correct: false },
  ],
  explain: "With only 6 rabbit photos next to 46 birds, the model barely learned what a rabbit looks like. Guessing 'bird' is right most of the time, so that's what it learned to do. The fix: collect more rabbit examples.",
};
