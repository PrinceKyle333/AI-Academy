"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, FastForward } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";
import { OrionImage } from "@/components/characters/Avatar";
import { audio } from "@/lib/audio";

interface Scene {
  eyebrow: string;
  text: string;
  art: "city" | "orion" | "glitch" | "letter";
}

const SCENES: Scene[] = [
  { eyebrow: "NEXUS · Year 2187", text: "NEXUS. A city where people and intelligent machines explore, invent and build the future together.", art: "city" },
  { eyebrow: "The Central Intelligence", text: "At its heart runs ORION — the AI that connects every system, every robot, every region.", art: "orion" },
  { eyebrow: "Three weeks ago", text: "ORION fractured. Its knowledge scattered across the regions. One by one, the lights went out.", art: "glitch" },
  { eyebrow: "Then a message arrived", text: "", art: "letter" },
];

function Art({ art, name }: { art: Scene["art"]; name: string }) {
  switch (art) {
    case "city":
      return (
        <div className="relative h-56 w-full max-w-xl sm:h-72">
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-2">
            {[60, 110, 80, 170, 220, 150, 95, 130, 70].map((h, i) => (
              <motion.div
                key={i}
                initial={{ height: 0 }}
                animate={{ height: h }}
                transition={{ delay: i * 0.06, duration: 0.6, ease: "easeOut" }}
                className="w-10 bg-gradient-to-t from-night-700 to-night-600 sm:w-12"
                style={{ boxShadow: "inset 0 0 0 1px #2c3a80" }}
              >
                <div className="grid grid-cols-2 gap-1 p-1.5">
                  {Array.from({ length: Math.floor(h / 18) * 2 }).map((_, j) => (
                    <div key={j} className={`h-1.5 ${(i + j) % 3 ? "bg-holo/70" : "bg-sun/60"}`} />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      );
    case "orion":
      return (
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }} className="relative h-56 w-56 sm:h-64 sm:w-64">
          <div className="absolute inset-0 animate-spin-slow rounded-full border-2 border-dashed border-holo/60" />
          <div className="absolute inset-6 rounded-full border border-nebula/60" />
          <div className="absolute inset-0 m-auto h-16 w-16 rounded-full bg-holo shadow-[0_0_80px_30px_rgba(94,242,255,0.45)]" />
        </motion.div>
      );
    case "glitch":
      return (
        <motion.div animate={{ x: [0, -6, 4, 0, 8, 0] }} transition={{ duration: 0.4, repeat: Infinity, repeatDelay: 1.2 }} className="h-56 w-56 sm:h-64 sm:w-64">
          <OrionImage className="h-full w-full animate-flicker rounded-full" />
        </motion.div>
      );
    case "letter":
      return (
        <motion.div initial={{ rotateX: 70, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ duration: 0.7 }} className="chamfer w-full max-w-md bg-ink p-px">
          <div className="chamfer bg-[#f4f1ff] px-7 py-6 text-left text-night-900">
            <div className="flex items-center gap-3 border-b border-night-900/15 pb-3">
              <LogoMark className="h-10 w-10" />
              <div className="font-display text-sm font-bold uppercase tracking-[0.2em]">NEXUS AI Academy</div>
            </div>
            <p className="mt-4 font-display text-lg font-semibold">Dear {name},</p>
            <p className="mt-2 leading-relaxed">
              You have been accepted into the AI Academy. NEXUS needs trainers who can teach machines to learn — and who can help us bring ORION back.
            </p>
            <p className="mt-2 leading-relaxed">Report to the academy plaza. Your companion is waiting.</p>
            <p className="mt-4 text-right font-display font-semibold">— Professor Nova, Director</p>
          </div>
        </motion.div>
      );
  }
}

export function IntroCutscene({ name, onDone }: { name: string; onDone: () => void }) {
  const [i, setI] = useState(0);
  const scene = SCENES[i];
  const last = i === SCENES.length - 1;

  const next = () => {
    audio.play("click");
    if (last) onDone();
    else setI((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (last) onDone();
        else setI((n) => n + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, onDone]);

  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col bg-night-950" exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#1d2160_0%,#05071a_70%)]" />
      <div className="relative flex flex-1 flex-col items-center justify-center gap-10 px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.5 }}
            className="flex w-full flex-col items-center gap-8 text-center"
          >
            <Art art={scene.art} name={name} />
            <div className="max-w-2xl">
              <div className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-holo">{scene.eyebrow}</div>
              {scene.text && <p className="mt-3 font-display text-2xl leading-snug font-semibold text-ink sm:text-3xl">{scene.text}</p>}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="relative flex items-center justify-between px-6 pb-6">
        <button onClick={onDone} className="flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-widest text-muted hover:text-ink">
          <FastForward size={14} /> Skip
        </button>
        <div className="flex gap-2">
          {SCENES.map((_, n) => (
            <div key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-8 bg-holo" : "w-1.5 bg-line"}`} />
          ))}
        </div>
        <Button variant="primary" onClick={next} silent>
          {last ? "Enter the Academy" : "Next"} <ChevronRight size={18} />
        </Button>
      </div>
    </motion.div>
  );
}
