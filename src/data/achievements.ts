export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: "bot" | "users" | "graduation" | "sparkles" | "gem" | "map" | "camera" | "tag" | "search" | "trees" | "brain" | "eye" | "chart" | "network" | "calendar" | "flame" | "book";
  xp: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "byte_online", title: "Hello, BYTE", description: "Wake up your AI companion.", icon: "bot", xp: 10 },
  { id: "socialite", title: "Making Friends", description: "Meet Pixel and Circuit.", icon: "users", xp: 15 },
  { id: "first_day", title: "First Day Survivor", description: "Complete Academy Orientation.", icon: "graduation", xp: 25 },
  { id: "perfect_sort", title: "Sharp Sorter", description: "Get 3 stars in the Orientation Challenge.", icon: "sparkles", xp: 30 },
  { id: "shard_seeker", title: "Shard Seeker", description: "Find all 3 hidden data shards around the academy.", icon: "gem", xp: 30 },
  { id: "explorer", title: "Into the Wild", description: "Travel through the World Gate for the first time.", icon: "map", xp: 20 },
  { id: "data_collector", title: "Field Researcher", description: "Collect samples from all 6 camera traps.", icon: "camera", xp: 25 },
  { id: "label_master", title: "Label Master", description: "Get 3 stars in Label the Samples.", icon: "tag", xp: 35 },
  { id: "data_detective", title: "Data Detective", description: "Get 3 stars in Data Detective.", icon: "search", xp: 35 },
  { id: "forest_restored", title: "Seeds of Data", description: "Restore the Great Data Tree.", icon: "trees", xp: 50 },
  { id: "forest_seeker", title: "Forest Forager", description: "Find all 3 hidden data shards in the Data Forest.", icon: "gem", xp: 30 },
  { id: "first_model", title: "Hello, Model", description: "Train your first real neural network.", icon: "brain", xp: 25 },
  { id: "sharp_eyes", title: "Sharp Eyes", description: "Get 3 stars at the Vision Bench.", icon: "eye", xp: 35 },
  { id: "gradient_surfer", title: "Gradient Surfer", description: "Get 3 stars at the Prediction Console.", icon: "chart", xp: 35 },
  { id: "deep_thinker", title: "Deep Thinker", description: "Solve all three datasets in the Network Forge.", icon: "network", xp: 40 },
  { id: "lab_restored", title: "Spark the Neurons", description: "Bring the Neural Network Lab back online.", icon: "brain", xp: 50 },
  { id: "lab_seeker", title: "Lab Rat", description: "Find all 3 hidden data shards in the Neural Network Lab.", icon: "gem", xp: 30 },
  { id: "daily_first", title: "Daily Duty", description: "Complete all three daily missions in one day.", icon: "calendar", xp: 30 },
  { id: "streak_3", title: "On a Roll", description: "Complete your daily missions 3 days in a row.", icon: "flame", xp: 50 },
  { id: "codex_half", title: "Bookworm", description: "Collect half of the cards in the AI Codex.", icon: "book", xp: 30 },
];

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
