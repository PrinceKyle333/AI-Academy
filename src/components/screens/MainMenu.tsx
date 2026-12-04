"use client";

import { motion } from "framer-motion";
import { Play, Plus, Settings, Shirt } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MenuBackground } from "./MenuBackground";
import { SettingsModal } from "./SettingsModal";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Avatar, FloatingByte } from "@/components/characters/Avatar";
import { useGameStore } from "@/store/gameStore";
import { levelFromXp, rankForLevel } from "@/data/progression";
import { CHARACTERS } from "@/data/characters";

export function MainMenu() {
  const router = useRouter();
  const hasSave = useGameStore((s) => s.hasSave);
  const appearance = useGameStore((s) => s.appearance);
  const xp = useGameStore((s) => s.xp);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const level = levelFromXp(xp);

  const previewAppearance = hasSave ? appearance : CHARACTERS.pixel.appearance!;

  const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.25 } } };
  const item = { hidden: { opacity: 0, x: -20 }, show: { opacity: 1, x: 0 } };

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <MenuBackground />

      <div className="relative z-10 mx-auto grid h-full max-w-7xl grid-cols-1 items-center gap-8 overflow-y-auto px-6 py-10 sm:px-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Logo />
            <p className="mt-6 max-w-md text-lg text-muted">
              <span className="text-ink">Collect Data. Train Intelligence. Build the Future.</span> ORION, the mind of NEXUS, is broken — and the Academy needs a new trainer.
            </p>
          </motion.div>

          <motion.nav variants={stagger} initial="hidden" animate="show" className="mt-10 flex w-full max-w-sm flex-col gap-3" aria-label="Main menu">
            {hasSave && (
              <motion.div variants={item}>
                <Button variant="primary" size="lg" className="w-full" icon={<Play size={20} fill="currentColor" />} onClick={() => router.push("/academy")}>
                  Continue
                </Button>
              </motion.div>
            )}
            <motion.div variants={item}>
              <Button
                variant={hasSave ? "secondary" : "primary"}
                size="lg"
                className="w-full"
                icon={hasSave ? <Plus size={20} /> : <Play size={20} fill="currentColor" />}
                onClick={() => (hasSave ? setConfirmNew(true) : router.push("/create"))}
              >
                {hasSave ? "New Game" : "Play"}
              </Button>
            </motion.div>
            {hasSave && (
              <motion.div variants={item}>
                <Button size="lg" className="w-full" icon={<Shirt size={20} />} onClick={() => router.push("/wardrobe")}>
                  Wardrobe
                </Button>
              </motion.div>
            )}
            <motion.div variants={item}>
              <Button size="lg" className="w-full" icon={<Settings size={20} />} onClick={() => setSettingsOpen(true)}>
                Settings
              </Button>
            </motion.div>
          </motion.nav>

          <p className="mt-8 text-xs text-muted/70">Move with WASD / arrow keys or tap · Interact with E · Best with sound on</p>
        </div>

        <motion.div
          className="relative hidden h-[min(70vh,620px)] items-end justify-center lg:flex"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          {/* pedestal */}
          <div className="absolute bottom-6 h-16 w-80 rounded-[50%] border border-holo/40 bg-holo/10 shadow-[0_0_60px_rgba(94,242,255,0.25)]" />
          <div className="absolute bottom-9 h-10 w-56 rounded-[50%] border border-nebula/40" />
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="relative z-10 mb-10 h-[78%]">
            <Avatar appearance={previewAppearance} className="h-full w-auto drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)]" />
          </motion.div>
          <FloatingByte mood={hasSave ? "happy" : "idle"} className="absolute top-[14%] right-[12%] z-20 h-32 w-32" />

          {hasSave && (
            <div className="absolute top-4 left-4 z-20 chamfer-sm bg-night-900/80 px-4 py-3 backdrop-blur">
              <div className="font-display text-xl font-bold">{appearance.name}</div>
              <div className="font-display text-xs uppercase tracking-[0.18em] text-sun">
                Lv {level} · {rankForLevel(level)}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      <div className="absolute right-4 bottom-3 z-10 font-display text-[11px] tracking-widest text-muted/60">v0.1 · PHASE 1 BUILD</div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Modal open={confirmNew} onClose={() => setConfirmNew(false)} title="Start a new game?" eyebrow="Warning" width="max-w-md">
        <p className="text-muted">
          This will overwrite <span className="text-ink">{appearance.name}</span>&apos;s progress (Level {level}). This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmNew(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => router.push("/create")}>Start over</Button>
        </div>
      </Modal>
    </main>
  );
}
