import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type TextSpeed = "slow" | "normal" | "fast" | "instant";
export type Graphics = "high" | "low";

export interface SettingsState {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphics: Graphics;
  reducedMotion: boolean;
  textSpeed: TextSpeed;
  update: (patch: Partial<Omit<SettingsState, "update" | "reset">>) => void;
  reset: () => void;
}

const DEFAULTS = {
  musicVolume: 0.45,
  sfxVolume: 0.7,
  muted: false,
  graphics: "high" as Graphics,
  reducedMotion: false,
  textSpeed: "normal" as TextSpeed,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      update: (patch) => set(patch),
      reset: () => set(DEFAULTS),
    }),
    { name: "ai-academy-settings", storage: createJSONStorage(() => localStorage) },
  ),
);

export const TEXT_SPEED_MS: Record<TextSpeed, number> = { slow: 40, normal: 22, fast: 10, instant: 0 };
