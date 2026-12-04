export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: "bot" | "users" | "graduation" | "sparkles" | "gem";
  xp: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "byte_online", title: "Hello, BYTE", description: "Wake up your AI companion.", icon: "bot", xp: 10 },
  { id: "socialite", title: "Making Friends", description: "Meet Pixel and Circuit.", icon: "users", xp: 15 },
  { id: "first_day", title: "First Day Survivor", description: "Complete Academy Orientation.", icon: "graduation", xp: 25 },
  { id: "perfect_sort", title: "Sharp Sorter", description: "Get 3 stars in the Orientation Challenge.", icon: "sparkles", xp: 30 },
  { id: "shard_seeker", title: "Shard Seeker", description: "Find all 3 hidden data shards around the academy.", icon: "gem", xp: 30 },
];

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
