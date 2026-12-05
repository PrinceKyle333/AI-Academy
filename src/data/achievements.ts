export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: "bot" | "users" | "graduation" | "sparkles" | "gem" | "map" | "camera" | "tag" | "search" | "trees";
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
];

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
