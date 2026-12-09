"use client";

import { motion } from "framer-motion";
import { BookOpen, Lock } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Eyebrow } from "@/components/ui/Panel";
import { CODEX, CODEX_CHAPTERS } from "@/data/codex";
import { useGameStore } from "@/store/gameStore";

const CHAPTER_COLOR: Record<(typeof CODEX_CHAPTERS)[number], string> = {
  Foundations: "#5ef2ff",
  Data: "#5dffb0",
  Training: "#ffc857",
  Networks: "#a78bfa",
  Classification: "#ff6fb5",
  Prediction: "#ff9f43",
  "The Big Picture": "#e8ecff",
};

export function CodexModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const flags = useGameStore((s) => s.flags);
  const got = CODEX.filter((c) => flags[c.flag]).length;

  return (
    <Modal open={open} onClose={onClose} title="AI Codex" eyebrow={`Concept cards · ${got}/${CODEX.length} collected`} width="max-w-4xl">
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-night-800">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-holo via-leaf to-nebula" initial={false} animate={{ width: `${(got / CODEX.length) * 100}%` }} />
      </div>
      <div className="space-y-6">
        {CODEX_CHAPTERS.map((ch) => (
          <section key={ch}>
            <Eyebrow className="!text-[inherit]">
              <span style={{ color: CHAPTER_COLOR[ch] }}>{ch}</span>
            </Eyebrow>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {CODEX.filter((c) => c.chapter === ch).map((c) => {
                const unlocked = !!flags[c.flag];
                return unlocked ? (
                  <article key={c.id} className="chamfer-sm relative bg-night-800 p-4" style={{ boxShadow: `inset 3px 0 0 ${CHAPTER_COLOR[ch]}` }}>
                    <div className="flex items-center gap-2">
                      <BookOpen size={15} style={{ color: CHAPTER_COLOR[ch] }} />
                      <h3 className="font-display text-[15px] font-bold">{c.title}</h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-snug text-ink/90">{c.body}</p>
                    <p className="mt-2 text-xs leading-snug text-muted"><b className="text-ink/70">Example:</b> {c.example}</p>
                  </article>
                ) : (
                  <article key={c.id} className="chamfer-sm flex flex-col items-start gap-1.5 bg-night-800/50 p-4 text-muted">
                    <div className="flex items-center gap-2">
                      <Lock size={14} />
                      <span className="font-display text-[15px] font-bold tracking-widest">? ? ?</span>
                    </div>
                    <p className="text-xs">{c.hint}</p>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
