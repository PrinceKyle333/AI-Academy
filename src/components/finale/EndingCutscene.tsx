"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChevronRight, Footprints, Gem, Star, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Avatar, ByteImage } from "@/components/characters/Avatar";
import { CODEX, unlockedCodex } from "@/data/codex";
import { CHALLENGES } from "@/data/missions";
import { levelProgress, rankForLevel } from "@/data/progression";
import { ALL_SHARDS, REGIONS } from "@/data/regions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

type Art = "reboot" | "regions" | "speaks" | "journey" | "credits";
const SCENES: { eyebrow: string; text: (name: string) => string; art: Art }[] = [
  { eyebrow: "ORION · System reboot", text: () => "The pipeline ran for the first time in weeks. Data, neurons, classes, predictions: every piece clicked into place.", art: "reboot" },
  { eyebrow: "Across NEXUS", text: () => "The Data Tree glowed. The Neural Core hummed. The City Sorter whirred back to life, and the Forecast Beacon lit up the valley.", art: "regions" },
  { eyebrow: "ORION", text: (name) => `"Trainer ${name}. Thank you. You did not just repair me. You taught me how to learn again."`, art: "speaks" },
  { eyebrow: "Your journey", text: () => "", art: "journey" },
  { eyebrow: "AI Academy · Train Your Own AI", text: () => "Thanks for playing! NEXUS is yours to explore: go for 3 stars everywhere, finish the Codex, and keep your daily streak alive.", art: "credits" },
];

function RestoredOrion({ size = "h-56 w-56 sm:h-64 sm:w-64" }: { size?: string }) {
  return (
    <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: "backOut" }} className={`relative ${size}`}>
      <div className="absolute inset-0 animate-spin-slow rounded-full border-[3px] border-holo/80 shadow-[0_0_40px_rgba(94,242,255,0.4)]" />
      <motion.div className="absolute inset-7 rounded-full border-2 border-dashed border-leaf/80" animate={{ rotate: -360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }} />
      <motion.div
        className="absolute inset-0 m-auto h-16 w-16 rounded-full bg-leaf"
        animate={{ boxShadow: ["0 0 50px 18px rgba(93,255,176,0.45)", "0 0 90px 34px rgba(93,255,176,0.6)", "0 0 50px 18px rgba(93,255,176,0.45)"] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      />
    </motion.div>
  );
}

function Journey() {
  const s = useGameStore();
  const lp = levelProgress(s.xp);
  const stars = Object.keys(CHALLENGES).reduce((a, id) => a + (s.missions[id]?.status === "completed" ? s.missions[id].stars : 0), 0);
  const maxStars = Object.keys(CHALLENGES).length * 3;
  const items = [
    { icon: Star, label: "Challenge stars", value: `${stars}/${maxStars}`, color: "text-sun" },
    { icon: Gem, label: "Data shards", value: `${s.shards.length}/${ALL_SHARDS.length}`, color: "text-leaf" },
    { icon: BookOpen, label: "Codex cards", value: `${unlockedCodex(s.flags).length}/${CODEX.length}`, color: "text-nebula" },
    { icon: Trophy, label: "Achievements", value: s.achievements.length, color: "text-[#ff8fcf]" },
    { icon: Footprints, label: "Steps walked", value: (s.stats.steps ?? 0).toLocaleString(), color: "text-holo" },
  ];
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="chamfer w-full max-w-2xl bg-line/80 p-px">
      <div className="chamfer flex flex-col items-center gap-5 bg-night-900 p-6 sm:flex-row sm:items-stretch">
        <div className="flex flex-col items-center">
          <div className="chamfer-sm h-40 w-32 overflow-hidden bg-gradient-to-b from-night-600 to-night-800 pt-2">
            <Avatar appearance={s.appearance} className="h-full w-full" />
          </div>
          <div className="mt-2 font-display text-lg font-bold">{s.appearance.name}</div>
          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-sun">Level {lp.level} · {rankForLevel(lp.level)}</div>
        </div>
        <ul className="grid flex-1 grid-cols-2 gap-2 self-center">
          {items.map((it) => (
            <li key={it.label} className="chamfer-sm flex items-center gap-3 bg-night-800 p-3 text-left">
              <it.icon size={20} className={it.color} />
              <div>
                <div className="font-display text-lg font-bold tabular-nums leading-tight">{it.value}</div>
                <div className="text-[11px] uppercase tracking-wider text-muted">{it.label}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

function ArtFor({ art }: { art: Art }) {
  switch (art) {
    case "reboot":
      return <RestoredOrion />;
    case "regions":
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["forest", "lab", "city", "valley"] as const).map((id, i) => (
            <motion.div
              key={id}
              initial={{ opacity: 0.15, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.55, duration: 0.5 }}
              className="chamfer-sm w-36 p-px"
              style={{ background: REGIONS[id].color }}
            >
              <div className="chamfer-sm bg-night-900 px-3 py-4 text-center">
                <motion.div
                  className="mx-auto h-10 w-10 rounded-full"
                  style={{ background: REGIONS[id].color }}
                  initial={{ boxShadow: "0 0 0px 0px transparent" }}
                  animate={{ boxShadow: `0 0 30px 8px ${REGIONS[id].color}88` }}
                  transition={{ delay: 0.4 + i * 0.55, duration: 0.6 }}
                />
                <div className="mt-2 font-display text-sm font-bold" style={{ color: REGIONS[id].color }}>{REGIONS[id].name}</div>
                <div className="text-[11px] text-muted">{REGIONS[id].concept}</div>
              </div>
            </motion.div>
          ))}
        </div>
      );
    case "speaks":
      return (
        <div className="flex items-end gap-6">
          <RestoredOrion size="h-44 w-44 sm:h-52 sm:w-52" />
          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1, y: [0, -8, 0] }} transition={{ delay: 0.6, y: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } }}>
            <ByteImage mood="excited" className="h-28 w-28" />
          </motion.div>
        </div>
      );
    case "journey":
      return <Journey />;
    case "credits":
      return (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-4">
          <div className="font-display text-4xl font-bold sm:text-6xl">
            <span className="bg-gradient-to-r from-holo via-nebula to-[#ff8fcf] bg-clip-text text-transparent">THE END</span>
          </div>
          <div className="text-sm italic text-muted">...of the beginning.</div>
        </motion.div>
      );
  }
}

/** Plays after ORION is rebooted. */
export function EndingCutscene({ name, onDone }: { name: string; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i === SCENES.length - 1;
  const scene = SCENES[i];

  useEffect(() => {
    audio.setTheme("finale");
    if (i === 0) audio.play("levelup");
    if (SCENES[i].art !== "regions") return;
    // One chime per region as it lights up.
    const timers = [0, 1, 2, 3].map((n) => setTimeout(() => audio.play("shard"), 600 + n * 550));
    return () => timers.forEach(clearTimeout);
  }, [i]);

  useEffect(() => {
    // Keys only advance once a scene has been on screen for a moment, so
    // mashing Enter through the reboot dialogue can't skip the ending.
    const readyAt = performance.now() + 1200;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
      e.preventDefault();
      if (performance.now() < readyAt) return;
      if (last) onDone();
      else setI((n) => n + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, last, onDone]);

  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col bg-night-950" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 1.2 } }} exit={{ opacity: 0, transition: { duration: 0.8 } }}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#0f3b4a_0%,#0b1036_45%,#05071a_75%)]" />
      <div className="relative flex flex-1 flex-col items-center justify-center gap-10 overflow-y-auto px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.5 }} className="flex w-full flex-col items-center gap-8 text-center">
            <ArtFor art={scene.art} />
            <div className="max-w-2xl">
              <div className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-leaf">{scene.eyebrow}</div>
              {scene.text(name) && <p className="mt-3 font-display text-xl leading-snug font-semibold text-ink sm:text-3xl">{scene.text(name)}</p>}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="relative flex items-center justify-between px-6 pb-6">
        <div className="flex gap-2">
          {SCENES.map((_, n) => (
            <div key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-8 bg-leaf" : "w-1.5 bg-line"}`} />
          ))}
        </div>
        <Button variant={last ? "reward" : "primary"} onClick={() => { audio.play("click"); if (last) onDone(); else setI((n) => n + 1); }} silent>
          {last ? "Return to the academy" : "Next"} <ChevronRight size={18} />
        </Button>
      </div>
    </motion.div>
  );
}
