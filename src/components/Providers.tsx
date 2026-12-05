"use client";

import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { audio } from "@/lib/audio";
import { useSettingsStore } from "@/store/settingsStore";
import { Toasts } from "./ui/Toasts";

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduced = useSettingsStore((s) => s.reducedMotion);
  const music = useSettingsStore((s) => s.musicVolume);
  const sfx = useSettingsStore((s) => s.sfxVolume);
  const muted = useSettingsStore((s) => s.muted);

  useEffect(() => audio.setVolumes(music, sfx, muted), [music, sfx, muted]);
  // In-game routes pick their theme per region (see AcademyScreen).
  useEffect(() => {
    if (!pathname.startsWith("/academy")) audio.setTheme("menu");
  }, [pathname]);

  // Browsers only allow audio after a user gesture.
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduced);
  }, [reduced]);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      {children}
      <Toasts />
    </MotionConfig>
  );
}
